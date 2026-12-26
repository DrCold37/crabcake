// POST { code } from /unlock. Opens the packs of a code and counts one use, unless this device already has them.
import { PACKS, reply, tidy, scramble, read } from './_codes.js';
import { isPreview, pretendCode, rowId } from './_shop.js';

const COOKIE = 'crabcake_packs';

export async function onRequestPost({ request, env }) {
  if (!env.CODES) return reply({ ok: false, why: 'not-ready' }, 503);
  const code = tidy((await read(request)).code);
  if (!code) return reply({ ok: false, why: 'unknown' });
  const pretend = pretendCode(request, code);
  let id = await scramble(code);
  try {
    const find = i => env.CODES.prepare('SELECT packs, used, allowed, off FROM codes WHERE id = ?').bind(i).first();
    let row = pretend ? { packs: pretend.packs.join('.'), used: 1, allowed: 3, off: 0 } : await find(id);
    if (!row && isPreview(request)) row = await find(id = await rowId(code, false)); // bought with a test card, so never good on the real site
    if (!row) return reply({ ok: false, why: 'unknown' });
    if (row.off) return reply({ ok: false, why: 'off' });

    const found = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)crabcake_packs=([a-z.]*)/);
    const have = (found ? found[1].split('.') : []).filter(p => p === 'all' || PACKS.includes(p));
    const packs = row.packs.split('.');
    const again = have.includes('all') || packs.every(p => have.includes(p));
    if (!again && !pretend) { // one step in the database, so two phones at once can't both take the last use
      const took = await env.CODES.prepare('UPDATE codes SET used = used + 1 WHERE id = ? AND off = 0 AND (allowed IS NULL OR used < allowed) RETURNING used').bind(id).first();
      if (!took) return reply({ ok: false, why: 'used-up' });
      row.used = took.used;
    }
    const all = [...new Set([...have, ...packs])], keep = all.includes('all') ? ['all'] : all;
    // Safari wipes what a page saves by itself after a week without a visit, but keeps a cookie that the site sends.
    // It says only which packs are open, so a wiped browser doesn't cost the family another use.
    return reply({ ok: true, packs: keep, opened: packs, again, left: row.allowed === null ? null : Math.max(0, row.allowed - row.used) }, 200,
      { 'Set-Cookie': `${COOKIE}=${keep.join('.')}; Path=/; Max-Age=34560000; SameSite=Lax${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}` });
  } catch { return reply({ ok: false, why: 'not-ready' }, 503); }
}
