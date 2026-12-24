"""The French recordings of Bonjour, Crabcake!

  python3 voice.py pack jobs.json                 every French line of data/bonjour.json that has no recording yet,
                                                  packed into texts for Ludo createSpeech (one recording per job)
  python3 voice.py cut jobs.json rec_dir out_dir  cuts rec_dir/<n>.mp3 into one clip per line, listens to
                                                  every clip with two speech recognizers and writes out_dir/report.json

Needs numpy, sherpa-onnx, ffmpeg, and in $ASR two models from the sherpa-onnx GitHub releases:
sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8 (knows French) and sherpa-onnx-whisper-medium.
A recognizer only shows that the right words can be understood. It cannot judge an accent."""
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
import unicodedata
from concurrent.futures import ProcessPoolExecutor

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASR = os.environ.get('ASR', '/home/user/w/asr')
NUMBERS = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt'.split()


def key(t):   # the same as in games/bonjour-crabcake.js
    return re.sub(r'\s+', ' ', t.replace('‘', "'").replace('’', "'")).strip().lower()


def lines():
    d = json.load(open(f'{ROOT}/data/bonjour.json'))
    f = d['friend']
    out = [f['hello'], f['come'], *f['cheers'], *f['oops'], f['yum']]
    for s in d['stops']:
        out += [w['fr'] for w in s['words']] + [' '.join(b[0]) for b in s['build']]
        for t in s['talk']:
            out += [t['fr']] + [a[0] for a in t['a']]
    return list(dict.fromkeys(out + [o[0] for o in d['cafe']['orders']]))


def pack(target):
    book = f'{ROOT}/assets/bonjour/voice/voice.json'
    done = json.load(open(book)) if os.path.exists(book) else {}
    todo = [{'k': key(t), 'id': hashlib.sha1(key(t).encode()).hexdigest()[:10], 's': t.replace('’', "'")} for t in lines() if key(t) not in done]
    for x in todo:   # a full stop keeps a single word from sounding like a question
        x['s'] = x['s'][0].upper() + x['s'][1:] + ('' if x['s'][-1] in '.!?' else '.')
    jobs = []
    for group, most in (([x for x in todo if len(x['s']) < 20], 16), ([x for x in todo if len(x['s']) >= 20], 14)):
        for i in range(0, len(group), most):
            part = group[i:i + most]
            jobs.append({'n': len(jobs), 'text': '\n\n'.join(x['s'] for x in part), 'lines': part})
    json.dump(jobs, open(target, 'w'), ensure_ascii=False, indent=1)
    print(len(todo), 'lines in', len(jobs), 'jobs')


def flat(t):
    t = re.sub(r'\d+', lambda m: NUMBERS[int(m[0])] if int(m[0]) < 21 else m[0], t.lower()).replace('œ', 'oe')
    t = unicodedata.normalize('NFD', t)
    return re.sub('[^a-z]', '', t)


def pcm(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


_models = {}


def hear(x, which):
    import sherpa_onnx
    if which not in _models:
        if which == 'parakeet':
            m = f'{ASR}/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/'
            _models[which] = sherpa_onnx.OfflineRecognizer.from_transducer(
                encoder=m + 'encoder.int8.onnx', decoder=m + 'decoder.int8.onnx', joiner=m + 'joiner.int8.onnx',
                tokens=m + 'tokens.txt', model_type='nemo_transducer', num_threads=2)
        else:
            m = f'{ASR}/sherpa-onnx-whisper-medium/medium-'
            _models[which] = sherpa_onnx.OfflineRecognizer.from_whisper(
                encoder=m + 'encoder.int8.onnx', decoder=m + 'decoder.int8.onnx', tokens=m + 'tokens.txt', language='fr', num_threads=2)
    s = _models[which].create_stream()
    s.accept_waveform(16000, np.concatenate([np.zeros(6400, np.float32), x, np.zeros(9600, np.float32)]))
    _models[which].decode_stream(s)
    return s.result.text.strip()


def by_words(x, job, runs, n):
    """Where the pauses inside a line are as long as those between lines: find each line in what was heard."""
    hear(x[:1600], 'parakeet')   # loads the recognizer
    s = _models['parakeet'].create_stream()
    s.accept_waveform(16000, x)
    _models['parakeet'].decode_stream(s)
    heard, times = '', []
    for tok, t in zip(s.result.tokens, s.result.timestamps):
        c = flat(tok)
        heard += c
        times += [t] * len(c)
    want = [flat(l['s']) for l in job['lines']]
    whole = ''.join(want)
    pos = [None] * len(whole)
    for m in difflib.SequenceMatcher(None, whole, heard, autojunk=False).get_matching_blocks():
        for i in range(m.size):
            pos[m.a + i] = times[m.b + i]
    cuts, c = [0], 0
    for w in want[:-1]:
        c += len(w)
        left = next((pos[i] for i in range(c - 1, -1, -1) if pos[i] is not None), 0) * 100
        right = next((pos[i] for i in range(c, len(whole)) if pos[i] is not None), n / 100) * 100
        near = [(j - i, i, j) for _, i, j in runs if j > left - 10 and i < right + 35 and (i + j) / 2 > cuts[-1] + 10]
        _, i, j = max(near) if near else (0, int(left), int(right))
        cuts.append((i + j) // 2)
    return [*cuts, n]


def cut_one(args):
    job, rec, out = args
    x = pcm(f'{rec}/{job["n"]}.mp3')
    h = 160
    n = len(x) // h
    db = 20 * np.log10(np.sqrt((x[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-6)
    quiet = db < np.percentile(db, 95) - 36
    runs, i = [], 0
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]:
            j += 1
        if quiet[i] and i > 5 and j < n - 5:
            runs.append((j - i, i, j))
        i = j
    need = len(job['lines']) - 1
    pauses = sorted(runs, reverse=True)
    cuts = [0, *sorted((a + b) // 2 for _, a, b in pauses[:need]), n]
    clear = need < 1 or len(pauses) == need or pauses[need - 1][0] > 1.25 * pauses[need][0]
    if not clear:
        cuts = by_words(x, job, runs, n)
    found = []
    for line, a, b in zip(job['lines'], cuts, cuts[1:]):
        loud = np.where(~quiet[a:b])[0]
        if not len(loud):
            continue
        start, end = max(a, a + loud[0] - 7) / 100, min(b, a + loud[-1] + 20) / 100
        y = x[int(start * 16000):int(end * 16000)]
        said = {m: hear(y, m) for m in ('parakeet', 'whisper')}
        score = {m: round(difflib.SequenceMatcher(None, flat(line['s']), flat(t), autojunk=False).ratio(), 2) for m, t in said.items()}
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.3f}', '-t', f'{end - start:.3f}', '-i', f'{rec}/{job["n"]}.mp3', '-af',
                        'loudnorm=I=-17:TP=-1.5:LRA=11,afade=t=in:d=0.01,areverse,afade=t=in:d=0.05,areverse',
                        '-ar', '32000', '-ac', '1', '-b:a', '64k', '-map_metadata', '-1', f'{out}/{line["id"]}.mp3'], check=True)
        found.append({**line, 'n': job['n'], 'said': said, 'score': score, 'len': round(end - start, 2), 'clear': bool(clear)})
    return found


def cut(jobs, rec, out):
    os.makedirs(out, exist_ok=True)
    report = f'{out}/report.json'
    seen = json.load(open(report)) if os.path.exists(report) else {}
    todo = [(j, rec, out) for j in json.load(open(jobs)) if os.path.exists(f'{rec}/{j["n"]}.mp3') and j['lines'][0]['id'] not in seen]
    with ProcessPoolExecutor(2) as pool:
        for found in pool.map(cut_one, todo):
            seen.update({f['id']: f for f in found})
            json.dump(seen, open(report, 'w'), ensure_ascii=False, indent=1)
            for f in found:
                if max(f['score'].values()) < 1 or not f['clear']:
                    print(f['n'], f['s'], '|', *f['said'].values(), '|', *f['score'].values(), f['len'], '' if f['clear'] else 'unclear pauses')


if __name__ == '__main__':
    {'pack': pack, 'cut': cut}[sys.argv[1]](*sys.argv[2:])
