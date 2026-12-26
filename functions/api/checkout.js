// GET: what is for sale. POST from the buttons on /packs: sends the grown-up to Stripe's own payment page.
import { reply } from './_codes.js';
import { SHOP, inQuebec, isPreview, stripeKey, startCheckout } from './_shop.js';

export async function onRequestGet({ request, env }) {
  const preview = isPreview(request), key = stripeKey(request, env), away = inQuebec(request);
  return reply({ away, open: !away && !!env.CODES && (!!key || preview), preview, pretend: preview && !key, prices: Object.fromEntries(Object.entries(SHOP).map(([k, v]) => [k, v.price])) });
}

export async function onRequestPost({ request, env }) {
  const { origin } = new URL(request.url);
  const go = to => new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store' } });
  if (request.headers.get('Origin') !== origin) return go(origin + '/packs');
  if (inQuebec(request)) return go(origin + '/packs');
  let item; try { item = (await request.formData()).get('item'); } catch { /* not our form */ }
  if (!Object.hasOwn(SHOP, item || '')) return go(origin + '/packs');
  const key = stripeKey(request, env);
  if (!key && isPreview(request)) return go(origin + '/thanks?order=pretend_' + item);
  if (!key || !env.CODES) return go(origin + '/packs?problem');
  try { return go((await startCheckout(key, origin, item)).url); } catch (e) { console.error(e.message); return go(origin + '/packs?problem'); }
}
