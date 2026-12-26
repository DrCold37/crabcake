// Which avatar items come in packs, and which packs this device has opened. Everything not listed here is free.
// The avatar maker shows the rest dimmed, with a lock. Games never ask this: what a child already wears, or a game lends, always shows.
const AvatarPacks = (function () {
  'use strict';
  const KEY = 'crabcake_packs_v1', COOKIE = /(?:^|;\s*)crabcake_packs=([a-z.]*)/;
  const PACKS = {
    fairy: { name: 'Fairy Tale', about: 'Castles, magic and wings.', items: { costumes: 'wizard royal knight mermaid', hats: 'witch crown knighthelm tiara flowers', backs: 'fairywings dragonwings', held: 'wand', bottoms: 'tutu', shoes: 'maryjanes', pets: 'dragon unicorn blackcat' } },
    adventure: { name: 'Big Adventure', about: 'Sea, space, jungle and snow.', items: { costumes: 'pirate astronaut explorer detective snowsuit', hats: 'piratehat helmet safari detectivecap', glasses: 'eyepatch snorkel', held: 'magnifier', tops: 'puffer', bottoms: 'oliveshorts', pets: 'turtle penguin' } },
    heroes: { name: 'Heroes and Helpers', about: 'The people who save the day.', items: { costumes: 'superhero firefighter chef scientist hockey soccer', hats: 'firehelmet chefhat hockeyhelmet hardhat traincap gradcap', glasses: 'mask goggles', backs: 'cape', pets: 'husky beagle' } },
    party: { name: 'Party Animals', about: 'Funny outfits, ears, treats and balloons.', items: { costumes: 'dino crab bee painter', hats: 'dinohood crabhood antennae party catears bunnyears headphones', glasses: 'hearts stars', held: 'balloon icecream paintbrush', tops: 'shirt', pets: 'bunny greyfold' } }
  };
  const home = {}; // 'hats witch' is in 'fairy'
  Object.keys(PACKS).forEach(function (p) {
    Object.keys(PACKS[p].items).forEach(function (list) { PACKS[p].items[list] = PACKS[p].items[list].split(' '); PACKS[p].items[list].forEach(function (id) { home[list + ' ' + id] = p; }); });
  });
  function saved() { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  // The cookie comes from our server when a code is used. It is still there after Safari wipes the rest.
  function open() {
    const c = document.cookie.match(COOKIE), all = saved().concat(c ? c[1].split('.') : []);
    return Object.keys(PACKS).filter(function (p) { return all.indexOf('all') >= 0 || all.indexOf(p) >= 0; });
  }
  function add(packs) { try { localStorage.setItem(KEY, JSON.stringify(Array.from(new Set(saved().concat(packs))))); } catch (e) { /* private mode: the cookie does it */ } }
  return { PACKS: PACKS, open: open, add: add, has: function (list, id, opened) { const p = home[list + ' ' + id]; return !p || (opened || open()).indexOf(p) >= 0; }, pack: function (list, id) { return home[list + ' ' + id] || ''; } };
})();
