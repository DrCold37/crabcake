// POST from /codes, the owner's page: make codes, look one up, add uses, turn one off or on. Needs the password in CODES_PASSWORD.
import { PACKS, reply, tidy, scramble, newCode, ready, read } from './_codes.js';

async function right(given, wanted) { // compares scrambled copies, so the time it takes gives nothing away
  const [a, b] = await Promise.all([scramble(String(given || '')), scramble(wanted)]);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const whole = (v, from, to) => Number.isInteger(v) && v >= from && v <= to;

export async function onRequestPost({ request, env }) {
  if (!env.CODES || !env.CODES_PASSWORD || env.CODES_PASSWORD.length < 12) return reply({ ok: false, why: 'not-ready' }, 503);
  const ask = await read(request);
  if (!await right(ask.password, env.CODES_PASSWORD)) {
    await new Promise(done => setTimeout(done, 1500)); // slows down guessing
    return reply({ ok: false, why: 'password' }, 401);
  }
  const db = env.CODES;
  await ready(db);

  if (ask.do === 'hello') return reply({ ok: true });

  if (ask.do === 'make') {
    const packs = Array.isArray(ask.packs) ? [...new Set(ask.packs)] : [], all = packs.includes('all');
    if (!packs.length || !packs.every(p => p === 'all' || PACKS.includes(p)) || !whole(ask.count, 1, 200) || !(ask.allowed === null || whole(ask.allowed, 1, 99))) return reply({ ok: false, why: 'form' }, 400);
    const codes = Array.from({ length: ask.count }, newCode), add = db.prepare('INSERT INTO codes (id, packs, allowed) VALUES (?, ?, ?)');
    const ids = await Promise.all(codes.map(scramble));
    await db.batch(ids.map(id => add.bind(id, all ? 'all' : packs.join('.'), ask.allowed)));
    return reply({ ok: true, codes });
  }

  const code = tidy(ask.code);
  if (!code) return reply({ ok: false, why: 'unknown' });
  const id = await scramble(code);
  if (ask.do === 'more') {
    if (!whole(ask.uses, 1, 20)) return reply({ ok: false, why: 'form' }, 400);
    await db.prepare('UPDATE codes SET allowed = MAX(allowed, used) + ? WHERE id = ? AND allowed IS NOT NULL').bind(ask.uses, id).run();
  } else if (ask.do === 'off' || ask.do === 'on') await db.prepare('UPDATE codes SET off = ? WHERE id = ?').bind(ask.do === 'off' ? 1 : 0, id).run();
  else if (ask.do !== 'look') return reply({ ok: false, why: 'form' }, 400);
  const row = await db.prepare('SELECT packs, used, allowed, off FROM codes WHERE id = ?').bind(id).first();
  return row ? reply({ ok: true, code, packs: row.packs.split('.'), used: row.used, allowed: row.allowed, off: !!row.off }) : reply({ ok: false, why: 'unknown' });
}
