// Shared by the code endpoints. The database keeps a scrambled copy of each code, what it opens and how often it was used.
// It never keeps anything about the family: no name, email, address or device.
export const PACKS = ['fairy', 'adventure', 'heroes', 'party'];
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0, 1, I or O, which look alike

export const reply = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

// 'crab 7kqm2 x4tdp' and 'CRAB-7KQM2-X4TDP' are the same code. Null when it can't be one.
export function tidy(text) {
  const t = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^CRAB(?=.{10}$)/, '');
  return t.length === 10 && [...t].every(c => LETTERS.includes(c)) ? 'CRAB-' + t.slice(0, 5) + '-' + t.slice(5) : null;
}

export async function scramble(code) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('crabcake pack ' + code)));
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function newCode() {
  const r = crypto.getRandomValues(new Uint8Array(10)); // 32 letters, so every byte is fair
  return tidy([...r].map(b => LETTERS[b % 32]).join(''));
}

export async function ready(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS codes (id TEXT PRIMARY KEY, packs TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0, allowed INTEGER, off INTEGER NOT NULL DEFAULT 0)').run();
}

export async function read(request) {
  try { const body = await request.json(); return body && typeof body === 'object' ? body : {}; } catch { return {}; }
}

async function right(given, wanted) { // compares scrambled copies, so the time it takes gives nothing away
  const [a, b] = await Promise.all([scramble(String(given || '')), scramble(wanted)]);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
// The owner's pages send the password in CODES_PASSWORD with every request. Gives the answer to send back when it is wrong, or null.
export async function refuse(ask, env) {
  if (!env.CODES_PASSWORD || env.CODES_PASSWORD.length < 12) return reply({ ok: false, why: 'not-ready' }, 503);
  if (await right(ask.password, env.CODES_PASSWORD)) return null;
  await new Promise(done => setTimeout(done, 1500)); // slows down guessing
  return reply({ ok: false, why: 'password' }, 401);
}
