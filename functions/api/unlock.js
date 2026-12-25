// POST { code } from /unlock. Opens the packs of a code and counts one use, unless this device already has them.
import { PACKS, reply, tidy, scramble, read } from './_codes.js';

const COOKIE = 'crabcake_packs';

export async function onRequestPost({ request, env }) {
  if (!env.CODES) return reply({ ok: false, why: 'not-ready' }, 503);
  const code = tidy((await read(request)).code);
  if (!code) return reply({ ok: false, why: 'unknown' });
  const id = await scramble(code);
  try {
    const row = await env.CODES.prepare('SELECT packs, used, allowed, off FROM codes WHERE id = ?').bind(id).first();
    if (!row || row.off) return reply({ ok: false, why: 'unknown' });

    const found = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)crabcake_packs=([a-z.]*)/);
    const have = (found ? found[1].split('.') : []).filter(p => p === 'all' || PACKS.includes(p));
    const packs = row.packs.split('.');
    const again = have.includes('all') || packs.every(p => have.includes(p));
    if (!again) { // one step in the database, so two phones at once can't both take the last use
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
