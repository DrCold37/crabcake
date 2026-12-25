// /codes: the owner's page. Every request carries the password; the server checks it.
(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, KEY = 'ck_codes_password', P = AvatarPacks.PACKS;
  let password = ''; try { password = localStorage.getItem(KEY) || ''; } catch (e) { /* type it each time */ }
  const WHY = { password: 'That password isn\u2019t right.', 'not-ready': 'The code list isn\u2019t set up in Cloudflare yet, or the password there is shorter than 12 characters.', unknown: 'There is no code like that. Check the letters.', form: 'Please check what you filled in.', offline: 'No answer. Check your internet and try again.' };
  const names = function (l) { return l.indexOf('all') >= 0 ? 'Every pack' : l.map(function (p) { return P[p] ? P[p].name : p; }).join(' and '); };
  function say(t) { $('said').hidden = !t; $('said').textContent = t || ''; }
  async function ask(body) {
    say('');
    let r; try { r = await (await fetch('/api/codes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ password: password }, body)) })).json(); } catch (e) { r = { why: 'offline' }; }
    if (!r.ok) { say(WHY[r.why] || WHY.offline); if (r.why === 'password') lock(); }
    return r;
  }
  function lock() { password = ''; try { localStorage.removeItem(KEY); } catch (e) { /* not kept */ } $('tools').hidden = true; $('enter').hidden = false; $('found').replaceChildren(); $('list').value = ''; $('made').hidden = true; }
  async function open() {
    const r = await ask({ do: 'hello' }); if (!r.ok) return;
    try { localStorage.setItem(KEY, password); } catch (e) { /* type it each time */ }
    $('enter').hidden = true; $('tools').hidden = false; $('password').value = '';
  }
  function show(r) {
    const box = $('found'), row = document.createElement('div'); row.className = 'pk-row';
    const p = document.createElement('p');
    p.textContent = names(r.packs) + '. Used ' + r.used + (r.allowed === null ? (r.used === 1 ? ' time' : ' times') + ', no limit.' : ' of ' + r.allowed + ' times.') + (r.off ? ' It is turned off.' : '');
    const add = function (label, body) { const b = document.createElement('button'); b.type = 'button'; b.className = 'cc-btn is-second'; b.textContent = label; b.addEventListener('click', async function () { b.disabled = true; const n = await ask(Object.assign({ code: r.code }, body)); if (n.ok) show(n); else b.disabled = false; }); row.appendChild(b); };
    if (r.allowed !== null) { add('Add 1 use', { do: 'more', uses: 1 }); add('Add 3 uses', { do: 'more', uses: 3 }); }
    add(r.off ? 'Turn on' : 'Turn off', { do: r.off ? 'on' : 'off' });
    box.replaceChildren(p, row);
  }
  $('which').innerHTML = Object.keys(P).concat('all').map(function (p) { return '<label><input type="checkbox" value="' + p + '">' + (p === 'all' ? 'Every pack, also later ones' : P[p].name) + '</label>'; }).join('');
  $('enter').addEventListener('submit', function (e) { e.preventDefault(); password = $('password').value; open(); });
  $('find').addEventListener('submit', async function (e) { e.preventDefault(); $('found').replaceChildren(); const r = await ask({ do: 'look', code: $('code').value }); if (r.ok) show(r); });
  $('make').addEventListener('submit', async function (e) {
    e.preventDefault();
    const packs = Array.from(document.querySelectorAll('#which input:checked')).map(function (i) { return i.value; }), go = e.submitter;
    if (!packs.length) return say('Choose what the code opens.');
    if (go) go.disabled = true;
    const r = await ask({ do: 'make', packs: packs, count: +$('count').value, allowed: $('allowed').value ? +$('allowed').value : null });
    if (go) go.disabled = false;
    if (r.ok) { $('made').hidden = false; $('list').value = r.codes.join('\n'); $('list').focus(); $('list').select(); }
  });
  $('copy').addEventListener('click', async function () { try { await navigator.clipboard.writeText($('list').value); $('copy').textContent = 'Copied'; setTimeout(function () { $('copy').textContent = 'Copy'; }, 1500); } catch (e) { $('list').select(); } });
  $('leave').addEventListener('click', lock);
  if (password) open();
})();
