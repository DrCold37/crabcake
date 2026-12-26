// /packs: the shop for grown-ups. The buttons are plain forms: our server sends the buyer on to Stripe's payment page.
(async function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); }, P = AvatarPacks.PACKS, all = Object.keys(P), mail = 'hello' + '\u0040' + 'crabcake.kids';
  document.querySelectorAll('[data-mail]').forEach(function (a) { a.href = 'mailto:' + mail; a.textContent = mail; });
  const say = function (t) { $('said').textContent = t; $('said').hidden = false; };
  const count = function (p) { return Object.keys(P[p].items).reduce(function (s, l) { return s + P[p].items[l].length; }, 0); };
  const money = function (c) { return '$' + (c / 100).toFixed(2); };
  let shop; try { shop = await (await fetch('/api/checkout')).json(); } catch (e) { return say('We couldn\u2019t load the packs. Please check your internet and try again.'); }
  if (shop.away) return say(shop.away === 'quebec' ? 'Avatar packs aren\u2019t sold in Quebec yet. If you have a code, you can still open it. Les ensembles d\u2019avatars ne sont pas encore vendus au Qu\u00e9bec.' : shop.away === 'province' ? 'Avatar packs aren\u2019t sold in your province yet. If you have a code, you can still open it.' : 'Avatar packs are only sold in parts of Canada and in the United States for now. If you have a code, you can still open it.');
  if (!shop.open) say('Packs aren\u2019t for sale yet. If you have a code, you can still open it.');
  else if (location.search === '?problem') { say('We couldn\u2019t start the payment, and nothing was charged. Please try again in a few minutes.'); history.replaceState(null, '', location.pathname); }
  else if (shop.preview) say(shop.pretend ? 'This is a preview. The buttons skip the payment and give a pretend code.' : 'This is a preview. Use Stripe\u2019s test card, 4242 4242 4242 4242. No money moves.');

  // Every item is drawn the way the avatar maker shows it: on a kid, up close, with nothing else in the way.
  const LISTS = { costumes: ['Costumes', 'costume', 'body'], hats: ['Hats', 'hat', 'head'], tops: ['Tops', 'topStyle', 'top'], bottoms: ['Bottoms', 'bottomStyle', 'bottom'], shoes: ['Shoes', 'shoeStyle', 'bottom'], glasses: ['Glasses and masks', 'glasses', 'head'], backs: ['On your back', 'back', 'back'], held: ['In your hand', 'held', 'hand'], pets: ['Pets'] };
  const KID = { gender: 'girl', look: 'girl', lashes: true, skin: 2, hairStyle: 'bob', hairColour: 'brown', topStyle: 'tee', top: 'white', bottomStyle: 'jeans', bottom: 'denim', shoeStyle: 'plain', shoeColour: 'white', costume: 'none', hat: 'none', glasses: 'none', back: 'none', held: 'none', petId: 'none' };
  let drawing = 0;
  async function pictures(jobs) {
    const mine = ++drawing;
    for (const j of jobs) {
      if (mine !== drawing) return; // closed, or another pack was opened
      const c = await CrabcakeAvatar.still({ state: j.look, view: j.view, height: 240 }); c.setAttribute('aria-hidden', 'true'); j.pic.replaceChildren(c);
      await new Promise(function (done) { setTimeout(done, 0); }); // lets a slow phone scroll in between
    }
  }
  function open(item) {
    const C = CrabcakeAvatar.catalog, box = $('box-items'), jobs = []; box.replaceChildren(); box.scrollTop = 0;
    $('box-name').textContent = item === 'four' ? 'All four packs' : P[item].name;
    (item === 'four' ? all : [item]).forEach(function (p) {
      if (item === 'four') { const h = document.createElement('h3'); h.className = 'is-pack'; h.textContent = P[p].name; box.append(h); }
      Object.keys(LISTS).filter(function (l) { return P[p].items[l]; }).forEach(function (l) {
        const L = LISTS[l], h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = L[0]; ul.className = 'pk-items';
        P[p].items[l].forEach(function (id) {
          const li = document.createElement('li'), pic = document.createElement('span'), it = C[l][id]; pic.className = l === 'costumes' ? 'pk-pic is-tall' : 'pk-pic'; li.append(pic, it.label); ul.append(li);
          if (l === 'pets') { const im = new Image(); im.alt = ''; im.src = CrabcakeAvatar.petImage(id); pic.append(im); return; }
          const look = Object.assign({}, KID); look[L[1]] = id;
          if (l === 'costumes') { if (it.hat) look.hat = it.hat; if (it.glasses) look.glasses = it.glasses; }
          jobs.push({ pic: pic, look: look, view: L[2] });
        });
        box.append(h, ul);
      });
    });
    $('box-buy').innerHTML = item !== 'four' && AvatarPacks.open().indexOf(item) >= 0 ? '' : buy(item, item === 'four' ? 'Buy all four' : 'Buy this pack');
    if (shop.open && $('box-buy').firstChild) { const l = document.createElement('p'); l.className = 'pk-license'; l.innerHTML = $('license').innerHTML; $('box-buy').prepend(l); }
    $('box').showModal(); document.documentElement.style.overflow = 'hidden'; pictures(jobs);
  }
  $('shop').addEventListener('click', function (e) { const b = e.target.closest('[data-see]'); if (b) open(b.dataset.see); });
  $('box-close').addEventListener('click', function () { $('box').close(); });
  $('box').addEventListener('click', function (e) { if (e.target === $('box')) $('box').close(); }); // a tap outside
  $('box').addEventListener('close', function () { drawing++; document.documentElement.style.overflow = ''; });

  const buy = function (item, label) { return shop.open ? '<form class="pk-buy" method="post" action="/api/checkout"><p class="pk-price">' + money(shop.prices[item]) + '</p><button class="cc-btn" name="item" value="' + item + '">' + label + '</button><p class="pk-ok">Kids need a grown-up\u2019s permission to buy.</p></form>' : ''; };
  $('license').hidden = !shop.open;
  function draw() {
    const has = AvatarPacks.open();
    const kids = function (l, item) { return '<button type="button" class="pk-kids is-tap" data-see="' + item + '" tabindex="-1" aria-hidden="true">' + l.map(function (n) { return '<img src="/assets/packs/' + n + '.webp" alt="" loading="lazy">'; }).join('') + '</button>'; };
    const see = function (item, n) { return '<button type="button" class="cc-btn is-second pk-see" data-see="' + item + '">See all ' + n + ' items</button>'; };
    $('shop').innerHTML = all.map(function (p) {
      return '<div class="cc-card">' + kids([p + '-0', p + '-1', p + '-2'], p) + '<h2>' + P[p].name + '</h2><p>' + P[p].about + '</p>' + see(p, count(p)) + (has.indexOf(p) >= 0 ? '<p class="pk-open">Open on this device</p>' : buy(p, 'Buy ' + P[p].name)) + '</div>';
    }).join('') + (has.length ? '' : '<div class="cc-card pk-four">' + kids(all.map(function (p) { return p + '-1'; }), 'four') + '<h2>All four packs</h2><p>Everything, with one code.' + (shop.open ? ' Save ' + money(all.reduce(function (s, p) { return s + shop.prices[p]; }, 0) - shop.prices.four) + '.' : '') + '</p>' + see('four', all.reduce(function (s, p) { return s + count(p); }, 0)) + buy('four', 'Buy all four') + '</div>');
  }
  draw();
  // A locked item in the avatar maker leads to /packs#fairy, which shows that pack
  const wanted = function () { const p = location.hash.slice(1); if (Object.hasOwn(P, p) && !$('box').open) open(p); };
  addEventListener('hashchange', wanted); wanted();
  addEventListener('pageshow', function (e) { if (e.persisted) draw(); });
})();
