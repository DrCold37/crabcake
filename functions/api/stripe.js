// Stripe calls this by itself. A paid order gets its code even if the buyer closed the page, and a full refund turns the code off.
import { reply, tidy } from './_codes.js';
import { stripeKey, stripe, finish, rowId } from './_shop.js';

async function signed(body, header, secret) {
  const parts = String(header || '').split(',').map(p => p.split('=')), time = (parts.find(p => p[0] === 't') || [])[1];
  if (!/^\d+$/.test(time || '') || Math.abs(Date.now() / 1000 - time) > 300) return false;
  const text = new TextEncoder(), key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  for (const [k, v] of parts) {
    if (k !== 'v1' || !/^[0-9a-f]{64}$/.test(v)) continue;
    if (await crypto.subtle.verify('HMAC', key, Uint8Array.from(v.match(/../g), h => parseInt(h, 16)), text.encode(time + '.' + body))) return true;
  }
  return false;
}

export async function onRequestPost({ request, env }) {
  const key = stripeKey(request, env);
  if (!key || !env.CODES || !env.STRIPE_WEBHOOK) return reply({ ok: false }, 503);
  const body = await request.text();
  if (!await signed(body, request.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK)) return reply({ ok: false }, 400);
  const event = JSON.parse(body), it = event.data.object;
  try { // an error makes Stripe try again later
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') await finish(key, it.id, env, new URL(request.url).origin);
    else if (event.type === 'charge.refunded' && it.refunded && it.payment_intent) {
      const [s] = (await stripe(key, 'checkout/sessions?limit=1&payment_intent=' + encodeURIComponent(it.payment_intent))).data, code = s && s.metadata && tidy(s.metadata.code);
      if (code) await env.CODES.prepare('UPDATE codes SET off = 1 WHERE id = ?').bind(await rowId(code, s.livemode)).run();
    }
  } catch (e) { console.error(e.message); return reply({ ok: false }, 500); }
  return reply({ ok: true });
}
