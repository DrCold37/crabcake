// POST { order } from /thanks. Asks Stripe whether the order is paid, and if so gives its code.
import { reply, read } from './_codes.js';
import { isPreview, stripeKey, finish, pretendOrder } from './_shop.js';

export async function onRequestPost({ request, env }) {
  const order = String((await read(request)).order || ''), key = stripeKey(request, env);
  const pretend = !key && isPreview(request) && order.startsWith('pretend_') && pretendOrder(order.slice(8));
  if (pretend) return reply({ ok: true, ...pretend });
  if (!/^cs_(test|live)_\w{10,250}$/.test(order)) return reply({ ok: false, why: 'unknown' });
  if (!key || !env.CODES) return reply({ ok: false, why: 'not-ready' }, 503);
  try { const r = await finish(key, order, env, new URL(request.url).origin); return reply({ ok: !!r.code, ...r }); } catch (e) { console.error(e.message); return reply({ ok: false, why: 'not-ready' }, 503); }
}
