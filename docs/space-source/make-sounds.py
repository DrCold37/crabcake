# Draws Space Crab's small sounds: the rover's beep, Neptune's wind and the Moon boing.
# Run from the repository root:  python3 docs/space-source/make-sounds.py   (needs numpy, scipy and ffmpeg)
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt
R = 44100
rng = np.random.default_rng(4)
def save(name, x):
    x = x / np.abs(x).max() * .8
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', '96k', f'assets/clay/space/audio/{name}.mp3'], input=x.astype('f4').tobytes(), check=True)
def swell(n, up, down):
    t = np.arange(n) / R
    return np.clip(t / up, 0, 1) * np.clip((n / R - t) / down, 0, 1)
t = np.arange(int(.22 * R)) / R
save('beep', sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 14) * a for f, a in ((880, 1), (1760, .25))) * swell(len(t), .005, .04))
n = int(1.5 * R)
t = np.arange(n) / R
noise = rng.standard_normal(n)
low, high = (sosfilt(butter(2, band, 'bandpass', fs=R, output='sos'), noise) for band in ((250, 600), (700, 1500)))
mix = np.sin(np.pi * t / 1.5) ** 2
save('wind', (low / low.std() * (1 - .6 * mix) + high / high.std() * .7 * mix) * swell(n, .35, .8))
t = np.arange(int(.6 * R)) / R
pitch = 170 + 330 * (t / .6) ** .7 + 28 * np.sin(2 * np.pi * 13 * t) * np.exp(-t * 3)
wave = np.cumsum(2 * np.pi * pitch / R)
save('boing', (np.sin(wave) + .35 * np.sin(2 * wave)) * np.exp(-t * 4.5) * swell(len(t), .008, .15))
