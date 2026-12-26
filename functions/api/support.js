// POST from the buttons on /support: sends the grown-up to Stripe's payment page. This is a plain payment with no code and no
// Managed Payments, which only covers digital products. Amounts are in Canadian cents.
import { stripeKey, stripe } from './_shop.js';

export const AMOUNTS = ['300', '500', '1000', '2000'];

export async function onRequestPost({ request, env }) {
  const { origin } = new URL(request.url);
  const go = to => new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store' } });
  if (request.headers.get('Origin') !== origin) return go(origin + '/support');
  let amount; try { amount = (await request.formData()).get('amount'); } catch { /* not our form */ }
  if (!AMOUNTS.includes(amount)) return go(origin + '/support');
  const key = stripeKey(request, env);
  if (!key) return go(origin + '/support?problem');
  try {
    return go((await stripe(key, 'checkout/sessions', {
      mode: 'payment', 'managed_payments[enabled]': 'false', // it is on by default in the Stripe account
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'cad',
      'line_items[0][price_data][unit_amount]': amount,
      'line_items[0][price_data][product_data][name]': 'Support Crabcake',
      'metadata[kind]': 'support', 'payment_intent_data[metadata][kind]': 'support',
      success_url: origin + '/support?thanks', cancel_url: origin + '/support'
    })).url);
  } catch (e) { console.error(e.message); return go(origin + '/support?problem'); }
}
