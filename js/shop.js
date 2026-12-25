// /packs: the shop for grown-ups. The buttons are plain forms: our server sends the buyer on to Stripe's payment page.
(async function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, P = AvatarPacks.PACKS, all = Object.keys(P), mail = 'hello' + '\u0040' + 'crabcake.kids';
  document.querySelectorAll('[data-mail]').forEach(function (a) { a.href = 'mailto:' + mail; a.textContent = mail; });
  const say = function (t) { $('said').textContent = t; $('said').hidden = false; };
  const count = function (p) { return Object.keys(P[p].items).reduce(function (s, l) { return s + P[p].items[l].length; }, 0); };
  const money = function (c) { return '$' + (c / 100).toFixed(2); };
  let shop; try { shop = await (await fetch('/api/checkout')).json(); } catch (e) { return say('We couldn\u2019t load the packs. Please check your internet and try again.'); }
  if (!shop.open) say('Packs aren\u2019t for sale yet. If you have a code, you can still open it.');
  else if (location.search === '?problem') { say('We couldn\u2019t start the payment, and nothing was charged. Please try again in a few minutes.'); history.replaceState(null, '', location.pathname); }
  else if (shop.preview) say(shop.pretend ? 'This is a preview. The buttons skip the payment and give a pretend code.' : 'This is a preview. Use Stripe\u2019s test card, 4242 4242 4242 4242. No money moves.');

  function draw() {
    const has = AvatarPacks.open();
    const buy = function (item, label) { return shop.open ? '<form class="pk-buy" method="post" action="/api/checkout"><p class="pk-price">' + money(shop.prices[item]) + '</p><button class="cc-btn" name="item" value="' + item + '">' + label + '</button></form>' : ''; };
    const kids = function (l) { return '<div class="pk-kids">' + l.map(function (n) { return '<img src="/assets/packs/' + n + '.webp" alt="" loading="lazy">'; }).join('') + '</div>'; };
    $('shop').innerHTML = all.map(function (p) {
      return '<div class="cc-card">' + kids([p + '-0', p + '-1', p + '-2']) + '<h2>' + P[p].name + '</h2><p>' + P[p].about + ' ' + count(p) + ' items.</p>' + (has.indexOf(p) >= 0 ? '<p class="pk-open">Open on this device</p>' : buy(p, 'Buy ' + P[p].name)) + '</div>';
    }).join('') + (has.length ? '' : '<div class="cc-card pk-four">' + kids(all.map(function (p) { return p + '-1'; })) + '<h2>All four packs</h2><p>' + all.reduce(function (s, p) { return s + count(p); }, 0) + ' items with one code.' + (shop.open ? ' Save ' + money(all.reduce(function (s, p) { return s + shop.prices[p]; }, 0) - shop.prices.four) + '.' : '') + '</p>' + buy('four', 'Buy all four') + '</div>');
  }
  draw();
  addEventListener('pageshow', function (e) { if (e.persisted) draw(); });
})();
