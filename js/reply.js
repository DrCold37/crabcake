// /reply: the owner writes to a parent in Crabcake's look. Every request carries the password; the server checks it and sends the email.
(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, KEY = 'ck_codes_password', START = 'Hi,\n\n\n\nThank you,\nCrabcake';
  const WHY = { password: 'That password isn\u2019t right.', 'not-ready': 'The password isn\u2019t set up in Cloudflare yet, or it is shorter than 12 characters.', form: 'Please fill in the subject and the message.', address: 'Please check the email address.', 'no-mail': 'Sending email isn\u2019t set up in Cloudflare yet.', 'not-sent': 'The email wasn\u2019t sent. Please try again in a minute.', offline: 'No answer. Check your internet and try again.' };
  let password = '', letter = null; try { password = localStorage.getItem(KEY) || ''; } catch (e) { /* type it each time */ }
  function say(t) { $('said').hidden = !t; $('said').textContent = t || ''; if (t) $('said').scrollIntoView({ block: 'center' }); }
  async function ask(body) {
    say('');
    let r; try { r = await (await fetch('/api/reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ password: password }, body)) })).json(); } catch (e) { r = { why: 'offline' }; }
    if (!r.ok) { say(WHY[r.why] || WHY.offline); if (r.why === 'password') lock(); }
    return r;
  }
  function edit() { $('look').hidden = true; $('write').hidden = false; }
  function clear() { $('to').value = ''; $('subject').value = 'Re: '; $('message').value = START; $('page').srcdoc = ''; letter = null; edit(); }
  function lock() { password = ''; try { localStorage.removeItem(KEY); } catch (e) { /* not kept */ } $('tools').hidden = true; $('enter').hidden = false; clear(); }
  async function open() {
    const r = await ask({ do: 'hello' }); if (!r.ok) return;
    try { localStorage.setItem(KEY, password); } catch (e) { /* type it each time */ }
    $('enter').hidden = true; $('tools').hidden = false; $('password').value = '';
  }
  $('enter').addEventListener('submit', function (e) { e.preventDefault(); password = $('password').value; open(); });
  $('write').addEventListener('submit', async function (e) {
    e.preventDefault(); const go = e.submitter; if (go) go.disabled = true;
    // One id for each finished letter, so tapping Send again after a lost answer can't send it twice
    const next = { id: Array.from(crypto.getRandomValues(new Uint8Array(12)), function (b) { return b.toString(16).padStart(2, '0'); }).join(''), to: $('to').value.trim(), subject: $('subject').value.trim(), message: $('message').value };
    if (letter && ['to', 'subject', 'message'].every(function (k) { return letter[k] === next[k]; })) next.id = letter.id;
    const r = await ask(Object.assign({ do: 'look' }, next)); if (go) go.disabled = false;
    if (!r.ok) return;
    letter = next; $('who').textContent = 'To ' + next.to + '. Subject: ' + next.subject; $('page').srcdoc = r.html;
    $('write').hidden = true; $('look').hidden = false; $('look').scrollIntoView();
  });
  $('change').addEventListener('click', edit);
  $('send').addEventListener('click', async function () {
    $('send').disabled = true; const to = letter.to, r = await ask(Object.assign({ do: 'send' }, letter)); $('send').disabled = false;
    if (r.ok) { clear(); say('Sent to ' + to + '. A copy is on its way to your own inbox.'); }
  });
  $('leave').addEventListener('click', lock);
  clear(); if (password) open();
})();
