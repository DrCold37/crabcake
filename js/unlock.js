// /unlock: a grown-up enters a pack code. A link such as /unlock#CRAB-XXXXX-XXXXX fills it in; nothing is used until they tap.
(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, P = AvatarPacks.PACKS, mail = 'hello' + '\u0040' + 'crabcake.kids';
  const names = function (l) { return l.indexOf('all') >= 0 ? 'every pack' : l.map(function (p) { return 'the ' + P[p].name + ' pack'; }).join(' and '); };

  function packs() {
    const open = AvatarPacks.open();
    $('packs').innerHTML = Object.keys(P).map(function (p) {
      const n = Object.keys(P[p].items).reduce(function (s, l) { return s + P[p].items[l].length; }, 0);
      return '<div class="cc-card"><div class="pk-kids">' + [0, 1, 2].map(function (i) { return '<img src="/assets/packs/' + p + '-' + i + '.webp" alt="" loading="lazy">'; }).join('') + '</div><h3>' + P[p].name + '</h3><p>' + P[p].about + ' ' + n + ' items.</p>' + (open.indexOf(p) >= 0 ? '<p class="pk-open">Open on this device</p>' : '') + '</div>';
    }).join('');
  }
  function say(title, text, html) {
    const box = $('said'); box.hidden = false; box.replaceChildren();
    const h = document.createElement('h2'), t = document.createElement('p'); h.textContent = title; t.textContent = text; box.append(h, t);
    if (html) box.insertAdjacentHTML('beforeend', html);
    box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  const write = function (code) { return '<a class="cc-btn" href="mailto:' + mail + '?subject=' + encodeURIComponent('Avatar pack code') + '&body=' + encodeURIComponent('My code: ' + code) + '">Email us</a><p>Or write to ' + mail + '.</p>'; };

  $('form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const code = $('code').value.trim(); if (!code) { $('code').focus(); return; }
    $('go').disabled = true;
    let r; try { r = await (await fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code }) })).json(); } catch (x) { r = { why: 'offline' }; }
    $('go').disabled = false;
    if (r.ok) {
      AvatarPacks.add(r.opened); packs(); $('form').reset(); if (location.hash) history.replaceState(null, '', location.pathname);
      const left = r.left === null ? '' : r.left ? ' This code has ' + r.left + (r.left === 1 ? ' spare use' : ' spare uses') + ' left, in case you need it again.' : ' That was the last use of this code.';
      say(r.again ? 'Already open here' : 'It\u2019s open!', (r.again ? 'This device already has ' + names(r.opened) + ', so no use was counted.' : 'You opened ' + names(r.opened) + ' on this device.') + left, '<a class="cc-btn" href="/avatar.html">Go to the avatar maker</a>');
    } else if (r.why === 'used-up') say('This code is used up', 'Each code works a few times. If you need it again, for a new phone or because your browser cleared its data, email us and we\u2019ll sort it out.', write(code.toUpperCase().replace(/[^A-Z0-9-]/g, '')));
    else if (r.why === 'off') say('This code is turned off', 'That happens after a refund. If you think it\u2019s a mistake, email us and we\u2019ll sort it out.', write(code.toUpperCase().replace(/[^A-Z0-9-]/g, '')));
    else if (r.why === 'unknown') say('We don\u2019t know that code', 'Please check each letter and number, or copy it from your email. Codes never use 0, 1, I or O.', write(code.toUpperCase().replace(/[^A-Z0-9-]/g, '')));
    else say('That didn\u2019t work', 'We couldn\u2019t check the code right now, and no use was counted. Please check your internet and try again in a few minutes.');
  });
  function fill() { const c = decodeURIComponent(location.hash.slice(1)); if (/^[\w-]{8,24}$/.test(c)) $('code').value = c.toUpperCase(); }
  addEventListener('hashchange', fill); fill(); packs();
})();
