// /thanks#order: shows the code of a paid order. The page can be reloaded or bookmarked.
(async function () {
  'use strict';
  const box = document.getElementById('said'), P = AvatarPacks.PACKS, mail = 'hello' + '\u0040' + 'crabcake.kids', order = location.hash.slice(1);
  const el = function (tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const link = function (text, href, cls) { const a = el('a', text, cls); a.href = href; return a; };
  function say(title, text, more) { box.replaceChildren(el('h2', title), el('p', text)); (more || []).forEach(function (m) { box.append(m); }); }
  const write = link('Email us', 'mailto:' + mail + '?subject=' + encodeURIComponent('My avatar pack order'), 'cc-btn');
  if (!order) return say('No order here', 'This page shows your code after you buy a pack.', [link('See the packs', '/packs', 'cc-btn')]);

  let r;
  for (let i = 0; i < 6; i++) { // some payments take a few seconds to clear
    try { r = await (await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order: order }) })).json(); } catch (e) { r = { why: 'not-ready' }; }
    if (r.ok || (r.why !== 'waiting' && r.why !== 'not-ready')) break;
    await new Promise(function (done) { setTimeout(done, 2500); });
  }
  if (r.ok) {
    const names = r.packs.length > 1 ? 'all four packs' : 'the ' + P[r.packs[0]].name + ' pack', copy = el('button', 'Copy the code', 'cc-btn is-second'), row = el('div', '', 'pk-row');
    copy.type = 'button';
    copy.addEventListener('click', async function () { try { await navigator.clipboard.writeText(r.code); copy.textContent = 'Copied'; } catch (e) { copy.textContent = 'Press and hold the code to copy it'; } });
    row.append(link('Open it on this device', '/unlock#' + r.code, 'cc-btn'), copy, link('Email it to yourself', 'mailto:?subject=' + encodeURIComponent('Our Crabcake avatar code') + '&body=' + encodeURIComponent('Code: ' + r.code + '\nIt opens ' + names + ' at https://crabcake.kids/unlock and is for our family only.'), 'cc-btn is-second'));
    say('Thank you!', 'This code opens ' + names + '. It is for your family only. It has 3 uses, so there are spares if you change devices or your browser clears its data.', [el('strong', r.code, 'pk-code'), el('p', r.mailed ? 'We\u2019ve also sent it to the email you paid with. If you don\u2019t see it, check your junk folder. Your receipt comes separately.' : 'Please keep it somewhere safe. It isn\u2019t in your receipt email.'), row]);
  } else if (r.why === 'waiting') say('Your payment is still going through', 'Please keep this page and reload it in a few minutes. Your code will be here.', [write]);
  else if (r.why === 'unpaid') say('This order wasn\u2019t paid', 'Nothing was charged. You can try again whenever you like.', [link('See the packs', '/packs', 'cc-btn')]);
  else if (r.why === 'refunded') say('This order was refunded', 'Its code no longer works.', [link('See the packs', '/packs', 'cc-btn')]);
  else if (r.why === 'unknown') say('We can\u2019t find this order', 'If you paid, email us and we\u2019ll send your code.', [write]);
  else say('We couldn\u2019t check your order', 'Your payment is safe. Please reload this page in a few minutes, or email us and we\u2019ll send your code.', [write]);
})();
