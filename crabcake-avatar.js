/* Crabcake avatars: one shared way to draw a child's clay avatar.
   Guide for pages and games: docs/avatar-guide.md

   The figure is a paper doll. Every picture in /assets/avatar is the same
   768 x 1024 stage with the figure in the same place, so parts stack without
   any measuring. Clothes, hair and skin are pale and get their colour here.
   Arms, legs and head are cut out of the stack and moved to animate it. */
const CrabcakeAvatar = (function () {
  'use strict';

  const STORAGE_KEY = 'crabcake_avatar_v1';
  const ART = '/assets/avatar/';
  const ART_VERSION = '2';
  const W = 768, H = 1024;

  // ── What a child can choose ──────────────────────────────────────────────
  // Ids that existed in the first avatar creator are marked (v1). Children have
  // them saved, so they must keep working.
  const SKINS = ['#ffe3cf', '#f7cfae', '#e9b283', '#dca06b', '#b5774a', '#80502f', '#5f3a25', '#c98d5e']; // 0-5 (v1)
  const HAIR_COLOURS = {
    blonde: '#f3cd5c', ginger: '#dd6a35', darkbrown: '#6b4028', black: '#383039', // (v1)
    brown: '#9a6238', auburn: '#97402f', white: '#f4eeee',
    pink: '#ff9cc4', purple: '#a883ea', blue: '#6bb6f2', teal: '#4fcbb8', rainbow: 'rainbow'
  };
  const CLOTH_COLOURS = {
    teal: '#35cdb2', red: '#f0574c', blue: '#4a9fe0', purple: '#a267d6', yellow: '#ffd23f', // (v1)
    pink: '#ffa9c6', green: '#55c077', orange: '#ff9a4a', grey: '#a9b4ba', white: '#ffffff', // (v1)
    navy: '#45587f', denim: '#6496c6', black: '#544763', olive: '#93a452', brown: '#a2694a' // (v1 bottoms)
  };
  const EYE_COLOURS = { black: '#221a26', brown: '#7b4a26', blue: '#3b8fd6', green: '#3f9d63', hazel: '#a8792e', violet: '#8458cf' };
  const LEGACY_SHOES = { // (v1) shoes were saved as a hex colour
    '#222222': 'black', '#ffffff': 'white', '#c8a060': 'brown', '#e74c3c': 'red', '#2471a3': 'blue', '#27ae60': 'green',
    '#8e44ad': 'purple', '#f1c40f': 'yellow', '#e67e22': 'orange', '#ff69b4': 'pink', '#95a5a6': 'grey', '#6e2f1a': 'brown'
  };

  const CATALOG = /*CATALOG*/{
    hair: { b1: { label: 'Wavy' }, b3: { label: 'Spiky' }, b2: { label: 'Afro' }, g1: { label: 'Ponytail', c: 1, tail: 520 }, g3: { label: 'Puffs', c: 1 }, buns: { label: 'Buns' }, bob: { label: 'Bob' }, short: { label: 'Short' }, buzz: { label: 'Buzz cut' }, curlytop: { label: 'Loose curls' }, long: { label: 'Long', back: 1 }, curls: { label: 'Big curls' }, g2: { label: 'Braids', c: 1 }, boxbraids: { label: 'Box braids', c: 1 }, hijab: { label: 'Headscarf', cloth: 1, cut: 1, back: 1 } }, hats: { witch: { label: 'Witch hat', cut: 1 }, helmet: { label: 'Space helmet', cut: 1, hood: 1 }, dinohood: { label: 'Dino hood', cut: 1, hood: 1 }, crabhood: { label: 'Crab hood', cut: 1, hood: 1 }, detectivecap: { label: 'Detective cap', cut: 1 }, crown: { label: 'Crown' }, chefhat: { label: 'Chef hat', cut: 1 }, traincap: { label: 'Train cap', cut: 1 }, hardhat: { label: 'Hard hat', cut: 1 }, firehelmet: { label: 'Fire helmet', cut: 1 }, hockeyhelmet: { label: 'Hockey helmet', cut: 1 }, knighthelm: { label: 'Knight helmet', cut: 1, hood: 1 }, cap: { label: 'Cap', cut: 1 }, beanie: { label: 'Woolly hat', cut: 1 }, party: { label: 'Party hat' }, antennae: { label: 'Bee antennae' }, safari: { label: 'Safari hat', cut: 1 }, catears: { label: 'Cat ears' }, flowers: { label: 'Flower crown' }, headphones: { label: 'Headphones' }, piratehat: { label: 'Pirate hat', cut: 1 }, gradcap: { label: 'Graduation cap', cut: 1 }, bunnyears: { label: 'Bunny ears' }, tiara: { label: 'Shell tiara' } },
    tops: { plain: { label: 'Long sleeves', long: 1, waist: 742 }, tee: { label: 'T-shirt' }, polo: { label: 'Polo' }, star: { label: 'Star', c: 1 }, raglan: { label: 'Baseball', c: 1 }, hoodie: { label: 'Hoodie', long: 1 }, stripe: { label: 'Stripes', c: 1 }, sweater: { label: 'Sweater', long: 1 }, puffer: { label: 'Puffy coat', long: 1 }, shirt: { label: 'Bow tie', long: 1, c: 1 } },
    bottoms: { leggings: { label: 'Leggings', long: 1 }, shorts: { label: 'Shorts' }, denim: { label: 'Denim shorts' }, oliveshorts: { label: 'Cargo shorts' }, jeans: { label: 'Jeans', long: 1 }, joggers: { label: 'Joggers', long: 1 }, trousers: { label: 'Trousers', long: 1 }, skirt: { label: 'Skirt', hem: 612 }, tutu: { label: 'Tutu', hem: 590 }, longskirt: { label: 'Long skirt', hem: 664, long: 1 } },
    shoes: { plain: { label: 'Slip-ons' }, hightops: { label: 'High-tops' }, boots: { label: 'Boots' }, maryjanes: { label: 'Party shoes' } },
    costumes: { pirate: { label: 'Pirate', hem: 615, hat: 'piratehat', glasses: 'eyepatch' }, astronaut: { label: 'Astronaut', hat: 'helmet' }, dino: { label: 'Dinosaur', hat: 'dinohood' }, wizard: { label: 'Wizard', hem: 664, hat: 'witch' }, superhero: { label: 'Superhero', back: 1, glasses: 'mask' }, crab: { label: 'Crab', hat: 'crabhood' }, detective: { label: 'Detective', hem: 616, hat: 'detectivecap' }, royal: { label: 'Royal', hem: 700, hat: 'crown' }, chef: { label: 'Chef', hat: 'chefhat' }, firefighter: { label: 'Firefighter', hat: 'firehelmet' }, hockey: { label: 'Hockey', hat: 'hockeyhelmet' }, knight: { label: 'Knight', hat: 'knighthelm' }, scientist: { label: 'Scientist', hem: 604, glasses: 'goggles' }, soccer: { label: 'Soccer', hat: 'cap', sleeves: false, legs: false }, snowsuit: { label: 'Snowsuit', hat: 'beanie' }, painter: { label: 'Painter', hat: 'party', sleeves: false }, bee: { label: 'Bumblebee', hat: 'antennae' }, explorer: { label: 'Explorer', hat: 'safari', sleeves: false, legs: false }, mermaid: { label: 'Mermaid', hem: 700, hat: 'tiara' } },
    glasses: { mask: { label: 'Hero mask' }, goggles: { label: 'Goggles' }, snorkel: { label: 'Snorkel' }, round: { label: 'Round glasses' }, hearts: { label: 'Heart shades' }, stars: { label: 'Star glasses' }, eyepatch: { label: 'Eyepatch' } }, backs: { cape: { label: 'Cape' }, fairywings: { label: 'Fairy wings' }, dragonwings: { label: 'Dragon wings' } }, held: { wand: { label: 'Magic wand' }, balloon: { label: 'Balloon' }, paintbrush: { label: 'Paintbrush' }, magnifier: { label: 'Magnifier' }, icecream: { label: 'Ice cream' } },
    pets: { golden: { label: 'Golden' }, husky: { label: 'Husky' }, beagle: { label: 'Beagle' }, tabby: { label: 'Tabby' }, greyfold: { label: 'Grey cat' }, blackcat: { label: 'Black cat' }, bunny: { label: 'Bunny' }, dragon: { label: 'Dragon' }, unicorn: { label: 'Unicorn' }, turtle: { label: 'Turtle' }, penguin: { label: 'Penguin' } }
  }/*END*/;

  const DEFAULTS = {
    avatarId: 'g1', gender: 'girl', skin: 0, hairStyle: null, hairColour: 'darkbrown', hat: 'none',
    topStyle: 'plain', top: 'teal', bottomStyle: 'leggings', bottom: 'navy', shoeColour: '#222222', shoeStyle: 'plain',
    petId: 'none', petBg: 'auto', avatarBg: 'none',
    costume: 'none', eyes: 'round', eyeColour: 'black', mouth: 'smile', glasses: 'none', back: 'none', held: 'none', freckles: false, aids: false
  };

  // The friend who plays along until a child has made an avatar.
  const GUEST = { avatarId: 'b1', hairStyle: 'curlytop', hairColour: 'brown', skin: 2, topStyle: 'star', top: 'yellow', bottomStyle: 'denim', bottom: 'denim',
    shoeStyle: 'hightops', shoeColour: '#e74c3c', mouth: 'smile', lashes: false };

  function has(list, id) { return !!list && Object.prototype.hasOwnProperty.call(list, id); }

  // Fill gaps and replace anything we can't draw, whatever version saved it.
  function normalise(saved) {
    const s = Object.assign({}, DEFAULTS, saved && typeof saved === 'object' ? saved : {});
    if (!s.hairStyle) s.hairStyle = s.avatarId;
    if (s.lashes === undefined) s.lashes = s.gender === 'girl';
    if (!SKINS[s.skin]) s.skin = 0;
    if (!has(HAIR_COLOURS, s.hairColour)) s.hairColour = 'darkbrown';
    if (!has(CLOTH_COLOURS, s.top)) s.top = 'teal';
    if (!has(CLOTH_COLOURS, s.bottom)) s.bottom = 'navy';
    if (!has(EYE_COLOURS, s.eyeColour)) s.eyeColour = 'black';
    [['hairStyle', 'hair', 'g1'], ['hat', 'hats', 'none'], ['topStyle', 'tops', 'plain'], ['bottomStyle', 'bottoms', 'leggings'],
      ['shoeStyle', 'shoes', 'plain'], ['costume', 'costumes', 'none'], ['glasses', 'glasses', 'none'], ['back', 'backs', 'none'], ['held', 'held', 'none'], ['petId', 'pets', 'none']
    ].forEach(function (r) { if (s[r[0]] !== 'none' && !has(CATALOG[r[1]], s[r[0]])) s[r[0]] = r[2]; });
    return s;
  }
  function shoeHex(v) { return CLOTH_COLOURS[LEGACY_SHOES[v] || v] || CLOTH_COLOURS.black; }

  function load() {
    try { return normalise(JSON.parse(localStorage.getItem(STORAGE_KEY)) || GUEST); } catch (e) { return normalise(GUEST); }
  }
  function save(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep playing */ }
    refreshHUD();
  }
  function isCustomised() { try { return !!localStorage.getItem(STORAGE_KEY); } catch (e) { return false; } }

  // ── Pictures ─────────────────────────────────────────────────────────────
  const images = {};
  function image(name) {
    if (!images[name]) {
      images[name] = new Promise(function (done) {
        const img = new Image();
        img.onload = function () { done(img); };
        img.onerror = function () { delete images[name]; done(null); }; // a missing part must never break a game
        img.src = ART + name + '.webp?v=' + ART_VERSION;
      });
    }
    return images[name];
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // Pale clay times a colour, with a little light put back so dark colours still look like clay.
  function tint(ctx, colour) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    if (colour === '#ffffff') return;
    let fill = colour;
    if (colour === 'rainbow') {
      fill = ctx.createLinearGradient(w * .3, h * .2, w * .7, h * .45);
      ['#ff8fa3', '#ffb86b', '#ffe066', '#86dba0', '#74c0f5', '#b794f6'].forEach(function (c, i) { fill.addColorStop(i / 5, c); });
    }
    const shape = canvas(w, h), sc = shape.getContext('2d');
    sc.drawImage(ctx.canvas, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(shape, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    free([shape]);
  }
  // Phones give a page little canvas memory, so hand it back at once instead of waiting for the browser to tidy up.
  function free(list) { list.forEach(function (c) { c.width = c.height = 0; }); }

  // The latest tinted parts are kept, so changing one thing redraws only that thing. They are shared: never draw on one.
  const kept = new Map(), ROOM = 12e6; // pixels, about 48 MB
  let used = 0;
  function part(name, colour, fixed, scale) {
    const id = [name, colour, scale].join('|'), size = Math.round(W * scale) * Math.round(H * scale);
    let p = kept.get(id);
    if (p) kept.delete(id);
    else {
      p = makePart(name, colour, fixed, scale); used += size;
      p.then(function (c) { if (!c && kept.get(id) === p) { kept.delete(id); used -= size; } }); // it didn't load: try again next time
    }
    p.size = size; kept.set(id, p); // newest last
    for (const old of kept) { if (used <= ROOM || old[1] === p) break; kept.delete(old[0]); used -= old[1].size; }
    return p;
  }
  // One picture, tinted, at the working scale. `name + '-c'` holds the parts that keep their own colour.
  async function makePart(name, colour, fixed, scale) {
    const got = await Promise.all([image(name), fixed ? image(name + '-c') : null]);
    if (!got[0]) return null;
    const c = canvas(Math.round(W * scale), Math.round(H * scale)), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(got[0], 0, 0, c.width, c.height);
    if (colour) tint(x, colour);
    if (got[1]) x.drawImage(got[1], 0, 0, c.width, c.height);
    return c;
  }


  // ── The figure ───────────────────────────────────────────────────────────
  // Stack the chosen parts into a few canvases that only change when the choices do.
  const pick = function (list, id) { return has(CATALOG[list], id) ? CATALOG[list][id] : null; };

  // `gear` is what a game lends the child, such as { hat: 'chefhat', held: 'spoon', face: 'snorkel', feet: 'flippers' }.
  // Their own hat stays on: a lent one only goes on a head without a hat.
  function lend(s, gear) {
    if (!gear) return s;
    const o = Object.assign({}, s);
    if (gear.hat && s.hat === 'none' && has(CATALOG.hats, gear.hat)) o.hat = gear.hat;
    if (gear.held && has(CATALOG.held, gear.held)) o.held = gear.held;
    if (gear.face && has(CATALOG.glasses, gear.face)) o.glasses = gear.face;
    return o;
  }

  async function build(state, scale, gear) {
    const s = lend(normalise(state), gear), feet = gear && gear.feet === 'flippers' ? gear.feet : null, skin = SKINS[s.skin], hair = HAIR_COLOURS[s.hairColour];
    const costume = s.costume !== 'none' ? pick('costumes', s.costume) : null;
    const top = pick('tops', s.topStyle), bottom = pick('bottoms', s.bottomStyle), hat = s.hat !== 'none' ? pick('hats', s.hat) : null;
    const hairItem = s.hairStyle !== 'none' ? pick('hair', s.hairStyle) : null;
    const get = await Promise.all([
      part('body', skin, false, scale), part('head', skin, false, scale),
      costume ? part('costume-' + s.costume, null, false, scale) : null,
      costume || feet ? null : part('shoes-' + s.shoeStyle, shoeHex(s.shoeColour), false, scale),
      costume ? null : part('bottom-' + s.bottomStyle, CLOTH_COLOURS[s.bottom], bottom && bottom.c, scale),
      costume ? null : part('top-' + s.topStyle, CLOTH_COLOURS[s.top], top && top.c, scale),
      hairItem ? part('hair-' + s.hairStyle, hairItem.cloth ? CLOTH_COLOURS[s.top] : hair, hairItem.c, scale) : null,
      hat ? part('hat-' + s.hat, null, false, scale) : null,
      hat && hat.cut ? image('cut-' + s.hat) : null,
      s.glasses !== 'none' ? part('glasses-' + s.glasses, null, false, scale) : null,
      s.back !== 'none' ? part('back-' + s.back, null, false, scale) : costume && costume.back ? part('costumeback-' + s.costume, null, false, scale) : null,
      s.held !== 'none' ? part('held-' + s.held, null, false, scale) : null,
      s.petId !== 'none' ? image('pet-' + s.petId) : null,
      hairItem && hairItem.back && !(hat && hat.hood) ? part('hairback-' + s.hairStyle, hairItem.cloth ? CLOTH_COLOURS[s.top] : hair, false, scale) : null,
      hairItem && hairItem.cut ? image('cut-' + s.hairStyle) : null,
      s.aids ? part('aids', null, false, scale) : null,
      feet ? part('shoes-' + feet, null, false, scale) : null
    ]);
    const w = Math.round(W * scale), h = Math.round(H * scale);
    const body = canvas(w, h), b = body.getContext('2d');
    const cover = costume || { sleeves: top && top.long, legs: bottom && bottom.long };
    if (get[0]) b.drawImage(get[0], 0, 0);
    // sleeves are sometimes slimmer than the bare arm, so take away skin that should be hidden
    b.save(); b.scale(scale, scale); b.globalCompositeOperation = 'destination-out'; b.beginPath();
    if (cover.sleeves !== false && (costume || cover.sleeves)) [0, 1].forEach(function (m) { trace(b, [[330, 480], [330, 660], [256, 727], [194, 644]], m); b.closePath(); });
    if (costume && cover.legs !== false) b.rect(290, 780, 196, 244);
    else if (cover.legs) { b.rect(290, 780, 196, 98); b.rect(290, 878, 38, 22); b.rect(448, 878, 38, 22); }
    b.fill(); b.restore();
    if (get[3]) b.drawImage(get[3], 0, 0);
    if (get[4]) { // the waistband is tucked in under the top
      b.save(); b.beginPath(); b.rect(316 * scale, 0, 144 * scale, h); const waist = (top && top.waist || 706) * scale; b.rect(0, waist, w, h); b.clip('nonzero'); b.drawImage(get[4], 0, 0); b.restore();
    }
    if (get[5]) b.drawImage(get[5], 0, 0);
    if (get[2]) b.drawImage(get[2], 0, 0);
    if (get[16]) { b.clearRect(0, 890 * scale, w, h); b.drawImage(get[16], 0, 0); }
    // hoods, scarves and brims hide the ears and the top of the head
    let head = get[1];
    if (head && (get[8] || get[14])) { head = canvas(w, h); head.getContext('2d').drawImage(get[1], 0, 0); }
    [get[8], get[14]].forEach(function (cut) {
      if (!cut || !head) return;
      const k = head.getContext('2d'); k.globalCompositeOperation = 'destination-out'; k.drawImage(cut, 0, 0, w, h); k.globalCompositeOperation = 'source-over';
    });
    const crown = canvas(w, h), c = crown.getContext('2d'); // everything in front of the face
    if (get[6]) c.drawImage(get[6], 0, 0);
    if (get[8]) { c.globalCompositeOperation = 'destination-out'; c.drawImage(get[8], 0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    if (hat && hat.cut && hairItem && hairItem.tail) c.clearRect(hairItem.tail * scale, 0, w, h); // a ponytail is tucked up into the hat
    if (get[15] && !(hat && hat.hood)) c.drawImage(get[15], 0, 0);
    if (get[9]) c.drawImage(get[9], 0, 0);
    if (get[7]) c.drawImage(get[7], 0, 0);
    const hem = (costume || bottom || {}).hem || 540;
    return { state: s, scale: scale, body: body, head: head, crown: crown, back: get[10], held: get[11], pet: get[12], tail: get[13], hem: hem + 236, own: head === get[1] ? [body, crown] : [body, crown, head],
      brow: hair === 'rainbow' || s.hairColour === 'white' ? '#7a5a52' : shade(hair, .62), line: shade(skin, .48) };
  }
  function mix(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v, i) { return Math.round(v * k[i]); }).join(',') + ')';
  }
  function shade(hex, k) { return mix(hex, [k, k, k]); }

  // Eyes, brows and mouth are drawn, so they can blink, talk and change expression.
  function drawFace(x, fig, pose) {
    const s = fig.state, eyes = pose.eyes || s.eyes, mouth = pose.mouth || s.mouth, ink = '#1d1620';
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    if (s.freckles) {
      x.fillStyle = fig.line; x.globalAlpha = .38;
      [[300, 462], [316, 456], [310, 472], [328, 468], [476, 462], [460, 456], [466, 472], [448, 468]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill(); });
      x.globalAlpha = 1;
    }
    [[335, -1], [439, 1]].forEach(function (e) {
      const cx = e[0], side = e[1], cy = 440, big = eyes === 'sparkle' ? 1.28 : 1;
      const shut = eyes === 'happy' || pose.blink > .6 || (eyes === 'wink' && side > 0);
      x.strokeStyle = fig.brow; x.lineWidth = 6.5; x.beginPath();
      const by = cy - 34 - (big - 1) * 14 - (pose.brow || 0);
      x.moveTo(cx + side * 17, by + 5 + (pose.worry ? 7 : 0)); x.quadraticCurveTo(cx + side * 4, by - 6, cx - side * 9, by - (pose.worry ? 6 : -1)); x.stroke();
      if (shut) {
        x.strokeStyle = ink; x.lineWidth = 6; x.beginPath();
        if (pose.blink > .6 && eyes !== 'happy') { x.moveTo(cx - 13, cy + 2); x.quadraticCurveTo(cx, cy + 9, cx + 13, cy + 2); }
        else { x.moveTo(cx - 14, cy + 6); x.quadraticCurveTo(cx, cy - 13, cx + 14, cy + 6); }
        x.stroke(); return;
      }
      const rx = 13 * big, ry = 15.5 * big * (1 - (pose.blink || 0) * .8);
      x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fillStyle = ink; x.fill(); x.clip();
      if (s.eyeColour !== 'black') {
        const g = x.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, shade(EYE_COLOURS[s.eyeColour], .55)); g.addColorStop(1, EYE_COLOURS[s.eyeColour]);
        x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx * .88, ry * .88, 0, 0, 7); x.fill();
        x.fillStyle = ink; x.beginPath(); x.ellipse(cx, cy, rx * .5, ry * .52, 0, 0, 7); x.fill();
      }
      x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(cx - 4 * big, cy - 6 * big, 3.6 * big, 4.6 * big, .3, 0, 7); x.fill();
      if (eyes === 'sparkle') { x.beginPath(); x.arc(cx + 5.5, cy + 7, 2.8, 0, 7); x.fill(); }
      x.restore();
      if (eyes === 'sleepy') {
        x.save(); x.beginPath(); x.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, 7); x.clip(); x.fillStyle = shade(SKINS[s.skin], .84); x.fillRect(cx - 20, cy - 20, 40, 17); x.restore();
        x.strokeStyle = ink; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 14, cy - 2); x.lineTo(cx + 14, cy - 2); x.stroke();
      }
      if (s.lashes) {
        x.strokeStyle = ink; x.lineWidth = 4;
        [[.75, 9], [.25, 7]].forEach(function (l) {
          const a = -Math.PI / 2 + side * (Math.PI / 2 - l[0]), px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
          x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l[1], py + Math.sin(a) * l[1] - 2); x.stroke();
        });
      }
    });
    const mx = 388, my = 492;
    x.strokeStyle = fig.line; x.lineWidth = 5;
    if (mouth === 'smile') { x.beginPath(); x.moveTo(mx - 27, my - 3); x.quadraticCurveTo(mx, my + 14, mx + 27, my - 3); x.stroke(); }
    else if (mouth === 'sad') { x.beginPath(); x.moveTo(mx - 18, my + 8); x.quadraticCurveTo(mx, my - 8, mx + 18, my + 8); x.stroke(); }
    else if (mouth === 'oh') { x.fillStyle = '#6d2436'; x.beginPath(); x.ellipse(mx, my + 3, 10, 12, 0, 0, 7); x.fill(); }
    else if (mouth === 'smirk') { x.beginPath(); x.moveTo(mx - 20, my + 3); x.quadraticCurveTo(mx + 8, my + 13, mx + 27, my - 7); x.stroke(); }
    else {
      const deep = mouth === 'grin' || mouth === 'braces' ? 21 : 32;
      const shape = function () { x.beginPath(); x.moveTo(mx - 31, my - 7); x.quadraticCurveTo(mx, my + 1, mx + 31, my - 7); x.quadraticCurveTo(mx + 22, my + deep, mx, my + deep); x.quadraticCurveTo(mx - 22, my + deep, mx - 31, my - 7); x.closePath(); };
      shape(); x.fillStyle = '#6d2436'; x.fill(); x.save(); x.clip();
      if (mouth === 'grin' || mouth === 'braces') {
        x.fillStyle = '#fffdf8'; x.fillRect(mx - 40, my - 12, 80, 40);
        if (mouth === 'braces') { x.strokeStyle = '#8fa3b8'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(mx - 34, my + 3); x.quadraticCurveTo(mx, my + 10, mx + 34, my + 3); x.stroke(); ['#ff7f73', '#ffd23f', '#58c493', '#4a9fe0', '#a267d6'].forEach(function (c, i) { x.fillStyle = c; const q = (i - 2) / 2; x.fillRect(mx + q * 20 - 3.5, my + 3 - Math.abs(q) * 2, 7, 7); }); }
      } else {
        x.fillStyle = '#ff8b94'; x.beginPath(); x.ellipse(mx, my + deep, 17, 13, 0, 0, 7); x.fill();
        x.fillStyle = '#fffdf8'; if (mouth === 'gap') { x.fillRect(mx - 14, my - 8, 12, 14); x.fillRect(mx + 3, my - 8, 12, 14); } else x.fillRect(mx - 40, my - 14, 80, 15);
      }
      x.restore(); shape(); x.lineWidth = 3.5; x.stroke();
      if (mouth === 'cheeky') { x.fillStyle = '#ff8b94'; x.beginPath(); x.ellipse(mx + 7, my + 27, 12, 15, -.15, 0, 7); x.fill(); x.strokeStyle = '#e06a78'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(mx + 7, my + 20); x.lineTo(mx + 8, my + 31); x.stroke(); }
    }
    x.restore();
  }

  // Cut lines for the moving parts, on the 768 x 1024 stage.
  const SHOULDER = [[322, 588], [454, 588]];
  const ARM = [[296, 552], [240, 556], [60, 600], [60, 790], [206, 790], [238, 742], [290, 688], [311, 655], [317, 608]];
  const TORSO_EDGE = [[296, 480], [300, 562], [313, 606], [311, 655], [290, 688], [238, 742], [206, 790], [60, 790]];
  function trace(x, pts, mirror) { pts.forEach(function (p, i) { const px = mirror ? 776 - p[0] : p[0]; if (i) x.lineTo(px, p[1]); else x.moveTo(px, p[1]); }); }

  function drawArm(x, fig, side, angle) {
    const p = SHOULDER[side];
    x.save(); x.translate(p[0], p[1]); x.rotate(side ? -angle : angle); x.translate(-p[0], -p[1]);
    x.save(); x.beginPath(); trace(x, ARM, side); x.closePath(); x.moveTo(p[0] + 30, p[1]); x.arc(p[0], p[1], 30, 0, Math.PI * 2, !side);
    x.clip('nonzero'); x.drawImage(fig.body, 0, 0, W, H); x.restore();
    if (side && fig.held) { x.translate(606, 716); x.rotate(angle * .75); x.translate(-606, -716); x.drawImage(fig.held, 0, 0, W, H); } // stays nearly upright
    x.restore();
  }

  // Draw one frame. The context must already be scaled so that one unit is one stage pixel.
  function drawFigure(x, fig, pose) {
    const p = pose || {};
    x.save();
    x.translate(388, 964 + (p.y || 0)); x.rotate(p.rot || 0); x.scale(p.sx || 1, p.sy || 1); x.translate(-388, -964);
    const lift = p.bob || 0;
    if (fig.back) { x.save(); x.translate(388, 640 + lift); x.scale(p.flap || 1, 1); x.translate(-388, -640); x.drawImage(fig.back, 0, 0, W, H); x.restore(); }
    const nod = function () { x.translate(388, 532 + (p.headY || 0)); x.rotate(p.headRot || 0); x.translate(-388, -532); };
    if (fig.tail) { x.save(); x.translate(0, lift); nod(); x.drawImage(fig.tail, 0, 0, W, H); x.restore(); }
    [0, 1].forEach(function (side) { // legs
      x.save(); x.translate(0, -((side ? p.legR : p.legL) || 0)); x.beginPath(); x.rect(side ? 388 : 0, fig.hem - 12, side ? 380 : 388, 1024);
      x.clip(); x.drawImage(fig.body, 0, 0, W, H); x.restore();
    });
    x.translate(0, lift);
    x.save(); x.beginPath(); trace(x, TORSO_EDGE); x.lineTo(60, fig.hem); x.lineTo(716, fig.hem); trace2(x); x.closePath(); x.clip(); x.drawImage(fig.body, 0, 0, W, H); x.restore();
    const a = [p.armL || 0, p.armR || 0];
    [0, 1].forEach(function (side) { if (a[side] < 1) drawArm(x, fig, side, a[side]); });
    x.save(); nod();
    x.drawImage(fig.head, 0, 0, W, H); drawFace(x, fig, p); x.drawImage(fig.crown, 0, 0, W, H);
    x.restore();
    [0, 1].forEach(function (side) { if (a[side] >= 1) drawArm(x, fig, side, a[side]); }); // raised hands go in front of hair
    x.restore();
  }
  function trace2(x) { for (let i = TORSO_EDGE.length - 1; i >= 0; i--) x.lineTo(776 - TORSO_EDGE[i][0], TORSO_EDGE[i][1]); }

  function drawPet(x, fig, t, action) {
    if (!fig.pet) return;
    const hop = action === 'cheer' || action === 'jump' || action === 'dance' ? Math.abs(Math.sin(t * 6 + .6)) * 46 : action === 'walk' ? Math.abs(Math.sin(t * 9)) * 16 : 0;
    const breathe = hop ? 1 : 1 + Math.sin(t * 2.6) * .014, size = 290;
    x.save(); x.translate(742, 972 - hop); x.rotate(Math.sin(t * 1.3) * .02); x.scale(2 - breathe, breathe);
    x.drawImage(fig.pet, -size / 2, -size, size, size); x.restore();
  }

  // ── Movement ─────────────────────────────────────────────────────────────
  const REST = -.42; // the art has its arms held out; at rest they hang lower
  const TAU = Math.PI * 2, sin = Math.sin;
  const ACTIONS = { // seconds per loop, and the pose at 0..1 of the loop
    idle: [3, function (u) { const b = sin(u * TAU); return { bob: b * 2.5, headRot: sin(u * TAU + 1) * .018, armL: REST + b * .035, armR: REST - b * .035 }; }],
    wave: [1.2, function (u) { return { bob: sin(u * TAU) * 2, headRot: .05, armL: REST, armR: 1.3 + sin(u * TAU * 2) * .24, mouth: 'laugh' }; }],
    walk: [.7, function (u) { const s = sin(u * TAU); return { bob: -Math.abs(s) * 7, rot: s * .022, legL: Math.max(0, s) * 22, legR: Math.max(0, -s) * 22, armL: REST + s * .28, armR: REST - s * .28, headRot: -s * .02 }; }],
    jump: [.9, function (u) { const crouch = u < .2 ? sin(u / .2 * Math.PI) : u > .85 ? sin((u - .85) / .15 * Math.PI) : 0, air = u > .2 && u < .85 ? sin((u - .2) / .65 * Math.PI) : 0; return { y: -air * 120, sy: 1 - crouch * .1 + air * .03, sx: 1 + crouch * .07 - air * .02, armL: REST + air * 1.5, armR: REST + air * 1.5, legL: air * 10, legR: air * 16, mouth: 'laugh' }; }],
    cheer: [1, function (u) { const h = Math.abs(sin(u * TAU)); return { y: -h * 44, sy: 1 + h * .025, sx: 1 - h * .015, armL: 1.32 + sin(u * TAU * 2) * .16, armR: 1.32 - sin(u * TAU * 2) * .16, headRot: sin(u * TAU) * .05, eyes: 'happy', mouth: 'laugh' }; }],
    dance: [1.6, function (u) { const s = sin(u * TAU), d = sin(u * TAU * 2); return { rot: s * .05, bob: Math.abs(d) * -10, legL: Math.max(0, d) * 18, legR: Math.max(0, -d) * 18, armL: .35 + s * .75, armR: .35 - s * .75, headRot: -s * .09, mouth: 'laugh' }; }],
    think: [2.6, function (u) { return { bob: sin(u * TAU) * 2, headRot: -.07 + sin(u * TAU) * .02, armL: REST, armR: .12 + sin(u * TAU) * .05, brow: 5, mouth: 'smirk' }; }],
    oops: [1.4, function (u) { const s = sin(u * TAU * 2) * (1 - u); return { headRot: s * .07, bob: 5, armL: -.1, armR: -.1, worry: true, mouth: 'sad' }; }],
    swim: [1.5, function (u) { const s = sin(u * TAU), k = sin(u * TAU * 2); return { bob: s * 5, headRot: s * .03, armL: .45 + s * .8, armR: .45 + s * .8, legL: Math.max(0, k) * 26, legR: Math.max(0, -k) * 26 }; }],
    stir: [1.3, function (u) { const s = sin(u * TAU), c = Math.cos(u * TAU); return { bob: Math.abs(s) * -3, rot: s * .02, headRot: s * .04, armL: REST + .2 + c * .1, armR: .05 + s * .3 }; }],
    toss: [.7, function (u) { const k = sin(Math.min(1, u * 1.4) * Math.PI); return { bob: -k * 10, headRot: -k * .05, armL: REST, armR: REST + k * 1.75, mouth: 'laugh' }; }],
    nod: [1.1, function (u) { const k = Math.abs(sin(u * TAU)); return { bob: k * 4, headY: k * 6, armL: REST, armR: REST + .5 + k * .1, mouth: 'smile' }; }],
    talk: [.9, function (u) { const m = Math.floor(u * 6) % 3; return { bob: sin(u * TAU) * 2, headRot: sin(u * TAU) * .025, armL: REST, armR: REST + .25 + sin(u * TAU) * .12, mouth: ['smile', 'laugh', 'oh'][m] }; }]
  };
  function poseAt(action, seconds) {
    const a = ACTIONS[action] || ACTIONS.idle, p = a[1]((seconds % a[0]) / a[0]);
    if (action === 'idle' || action === 'think' || action === 'walk') { const k = seconds % 3.7; p.blink = k > 3.5 ? 1 : 0; }
    p.flap = 1 - Math.abs(sin(seconds * 3.2)) * .07;
    return p;
  }

  const VIEWS = { body: [54, 24, 668, 976], pet: [54, 24, 846, 976], head: [133, 66, 510, 510], round: [188, 208, 400, 400], face: [238, 318, 300, 226], top: [168, 512, 440, 330], bottom: [218, 680, 340, 306], stage: [0, 0, 768, 1024], hand: [330, 420, 500, 500], back: [44, 380, 688, 620] };

  function paint(cv, fig, view, pose, t, action, flip) {
    const x = cv.getContext('2d'), v = VIEWS[view], k = Math.min(cv.width / v[2], cv.height / v[3]);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high';
    x.setTransform(flip ? -k : k, 0, 0, k, cv.width / 2 + (flip ? 1 : -1) * (v[0] + v[2] / 2) * k, cv.height - (v[1] + v[3]) * k);
    if (view === 'pet') drawPet(x, fig, t || 0, action);
    drawFigure(x, fig, pose);
  }

  // ── What pages and games use ─────────────────────────────────────────────
  const calm = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };

  // A still picture on a new canvas.
  async function still(options) {
    const o = options || {}, view = o.view || 'body', v = VIEWS[view], h = o.height || 256;
    const fig = await build(o.state || load(), Math.min(1, h / v[3]), o.gear);
    const c = canvas(Math.round(h * v[2] / v[3]), h);
    paint(c, fig, view, o.action ? poseAt(o.action, o.time || .3) : { armL: REST, armR: REST }, 0, o.action);
    free(fig.own);
    return c;
  }

  // A live, moving avatar inside an element.
  function mount(el, options) {
    const o = options || {}, cv = canvas(1, 1), x = o.pet === false ? 'body' : null;
    let gear = o.gear, view = o.view || x || 'pet', fig = null, action = o.action || 'idle', began = performance.now(), then = null, frame = 0, dead = false, seen = true, turn = 0;
    cv.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label || 'Your avatar');
    el.appendChild(cv);
    function size() {
      const r = el.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true; }
      return false;
    }
    function draw(t) { if (fig) paint(cv, fig, view, calm() ? Object.assign({}, poseAt(action, .3), { blink: 0 }) : poseAt(action, t), calm() ? 0 : t, action, o.flip); }
    function tick(now) {
      frame = 0; if (dead) return;
      let t = (now - began) / 1000;
      if (then && t >= then.after) { action = then.next; began = now; t = 0; then = null; }
      draw(t);
      if (seen && (!calm() || then)) frame = requestAnimationFrame(tick);
    }
    function wake() { if (!frame && !dead) frame = requestAnimationFrame(tick); }
    let own = o.state;
    async function setState(state) {
      const mine = ++turn; own = state; size();
      const v = VIEWS[view], made = await build(state || load(), Math.min(1, Math.max(.25, cv.height / v[3])), gear);
      if (mine === turn && !dead) { const old = fig; fig = made; if (old) free(old.own); draw((performance.now() - began) / 1000); wake(); } else free(made.own);
    }
    const ro = window.ResizeObserver ? new ResizeObserver(function () { if (size()) { draw((performance.now() - began) / 1000); // a new size empties the canvas, so fill it at once
      if (fig && cv.height / VIEWS[view][3] > fig.scale * 1.3) setState(own); wake(); } }) : null;
    const io = window.IntersectionObserver ? new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }) : null;
    if (ro) ro.observe(el); if (io) io.observe(el);
    const api = {
      canvas: cv, setState: setState,
      // play('cheer') loops; play('cheer', 2) runs it for 2 seconds, then goes back to idle
      play: function (name, seconds, next) { action = ACTIONS[name] ? name : 'idle'; began = performance.now(); then = seconds ? { after: seconds, next: next || 'idle' } : null; wake(); return api; },
      // lend something for a while: setGear({ held: 'spoon' }), or setGear() to take it back
      setGear: function (g) { gear = g; return setState(fig ? own : o.state); },
      setView: function (name) { if (VIEWS[name]) { view = name; wake(); } return api; },
      destroy: function () { dead = true; if (frame) cancelAnimationFrame(frame); if (ro) ro.disconnect(); if (io) io.disconnect(); cv.remove(); }
    };
    api.ready = setState(o.state);
    return api;
  }

  // Every frame of some actions on one canvas, for canvas and Phaser games.
  async function sheet(options) {
    const o = options || {}, h = o.height || 192, fps = o.fps || 12, names = o.actions || ['idle', 'walk', 'cheer', 'oops'];
    const fig = await build(o.state || load(), Math.min(1, h / H), o.gear), fw = Math.round(h * W / H), anims = {};
    let n = 0;
    names.forEach(function (name) { const len = Math.max(4, Math.round((ACTIONS[name] || ACTIONS.idle)[0] * fps)); anims[name] = { start: n, end: n + len - 1, frames: len, fps: fps }; n += len; });
    const cols = Math.max(1, Math.min(n, Math.floor(2048 / fw))), c = canvas(cols * fw, Math.ceil(n / cols) * h), one = canvas(fw, h), x = c.getContext('2d');
    names.forEach(function (name) {
      const a = anims[name], len = (ACTIONS[name] || ACTIONS.idle)[0];
      for (let i = 0; i < a.frames; i++) { paint(one, fig, 'stage', poseAt(name, i / a.frames * len), 0, name); const f = a.start + i; x.drawImage(one, f % cols * fw, Math.floor(f / cols) * h); }
    });
    free(fig.own);
    return { canvas: c, frameWidth: fw, frameHeight: h, columns: cols, count: n, animations: anims, originX: 388 / W, originY: 964 / H };
  }

  // Phaser 3: adds the texture and one animation per action, named key + '-' + action.
  async function addToPhaser(scene, key, options) {
    const s = await sheet(options);
    if (!scene.sys || !scene.sys.isActive()) return null; // the child left the scene while it loaded
    if (scene.textures.exists(key)) { Object.keys(s.animations).forEach(function (a) { scene.anims.remove(key + '-' + a); }); scene.textures.remove(key); }
    const tex = scene.textures.addCanvas(key, s.canvas);
    for (let i = 0; i < s.count; i++) tex.add(i, 0, i % s.columns * s.frameWidth, Math.floor(i / s.columns) * s.frameHeight, s.frameWidth, s.frameHeight);
    Object.keys(s.animations).forEach(function (a) {
      const m = s.animations[a], frames = [];
      for (let i = m.start; i <= m.end; i++) frames.push({ key: key, frame: i });
      scene.anims.create({ key: key + '-' + a, frames: frames, frameRate: m.fps, repeat: -1 });
    });
    return s;
  }

  // ── The small round avatar in page headers and game bars ─────────────────
  const BADGE_KEY = 'crabcake_avatar_pic_v1'; // last drawn badge, so it shows at once and without loading any art
  function css() {
    if (document.getElementById('ck-hud-style')) return;
    const s = document.createElement('style'); s.id = 'ck-hud-style';
    s.textContent = '.ck-hud{display:inline-flex;align-items:center;text-decoration:none;flex-shrink:0;border-radius:99px;pointer-events:auto}.ck-hud img{display:block;width:100%;height:100%}' +
      '.ck-hud span{display:block;border-radius:50%;box-shadow:inset 0 -3px 5px rgba(64,38,79,.18),0 3px 6px rgba(64,38,79,.28);overflow:hidden;flex-shrink:0}.ck-hud span+span{margin-left:-6px}' +
      '.ck-hud.is-new span{display:grid;place-items:center;background:#ffe27a;color:#40264f;font:700 1em/1 Fredoka,system-ui,sans-serif}';
    document.head.appendChild(s);
  }
  function badgeColour(v, spare) { return v && v !== 'none' && v !== 'auto' ? v : spare; }
  async function badge(state) {
    const s = normalise(state), id = 'round' + ART_VERSION + JSON.stringify(s);
    try { const old = JSON.parse(localStorage.getItem(BADGE_KEY)); if (old && old.id === id) return old; } catch (e) { /* draw it again */ }
    const head = await still({ state: s, view: 'round', height: 128 }), out = { id: id, head: head.toDataURL('image/webp', .9), pet: '' };
    const pet = s.petId !== 'none' ? await image('pet-' + s.petId) : null;
    if (pet) { const c = canvas(96, 96); c.getContext('2d').drawImage(pet, 4, 6, 88, 88); out.pet = c.toDataURL('image/webp', .9); }
    try { localStorage.setItem(BADGE_KEY, JSON.stringify(out)); } catch (e) { /* storage full: draw each time */ }
    return out;
  }
  async function injectHUD(el, options) {
    if (!el) return;
    css();
    const o = options || {}, link = el.dataset.hudLink || '/avatar.html';
    let size = o.size || parseInt(el.dataset.hudSize, 10) || 52;
    if (size > 40 && window.matchMedia && matchMedia('(max-width:600px)').matches && !el.closest('header,nav')) size = 38; // game bars are tight on phones
    const a = document.createElement('a'); a.href = link; a.className = 'ck-hud';
    if (!isCustomised()) {
      a.classList.add('is-new'); a.title = 'Create your avatar and pet'; a.setAttribute('aria-label', a.title);
      a.innerHTML = '<span style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .5) + 'px">+</span>';
    } else {
      const s = load(), b = await badge(s), p = Math.round(size * .78);
      a.title = 'Change your avatar'; a.setAttribute('aria-label', a.title);
      a.innerHTML = '<span style="width:' + size + 'px;height:' + size + 'px;background:' + badgeColour(s.avatarBg, '#9ad8f7') + '"><img alt="" src="' + b.head + '"></span>' +
        (b.pet && o.showPet !== false ? '<span style="width:' + p + 'px;height:' + p + 'px;background:' + badgeColour(s.petBg, '#ffe27a') + '"><img alt="" src="' + b.pet + '"></span>' : '');
    }
    el.replaceChildren(a); el.style.display = 'inline-flex';
  }
  function refreshHUD() { document.querySelectorAll('[id$="-avatar-hud"]').forEach(function (el) { injectHUD(el); }); }

  return {
    load: load, save: save, isCustomised: isCustomised, normalise: normalise,
    mount: mount, still: still, sheet: sheet, addToPhaser: addToPhaser, injectHUD: injectHUD, refreshHUD: refreshHUD,
    petImage: function (id) { return ART + 'pet-' + id + '.webp?v=' + ART_VERSION; },
    actions: Object.keys(ACTIONS), catalog: CATALOG,
    // skinSeen: the skin as it looks on the clay, which is a little darker than the tint. For buttons.
    colours: { skin: SKINS, skinSeen: SKINS.map(function (c) { return mix(c, [.94, .89, .86]); }), hair: HAIR_COLOURS, cloth: CLOTH_COLOURS, eyes: EYE_COLOURS, legacyShoes: LEGACY_SHOES }
  };
})();
