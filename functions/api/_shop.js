// Shared by the shop endpoints. Prices are in Canadian cents, before tax. This is the only place to change them.
import { PACKS, tidy, scramble, newCode, ready } from './_codes.js';
import { mailCode } from './_mail.js';

export const SHOP = {
  fairy: { name: 'Fairy Tale avatar pack', price: 499, packs: ['fairy'] },
  adventure: { name: 'Big Adventure avatar pack', price: 499, packs: ['adventure'] },
  heroes: { name: 'Heroes and Helpers avatar pack', price: 499, packs: ['heroes'] },
  party: { name: 'Party Animals avatar pack', price: 499, packs: ['party'] },
  four: { name: 'All four avatar packs', price: 1599, packs: ['fairy', 'adventure', 'heroes', 'party'] }
};
export const USES = 3;
const TAX_CODE = 'txcd_10000000'; // Stripe's category for digital services. Stripe works out the sales tax from it.

// A preview address or this computer. crabcake.kids and everything else counts as the real site.
export function isPreview(request) {
  const host = new URL(request.url).hostname;
  return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.crabcake.pages.dev');
}
// Packs are sold in Canada and the United States, the places whose rules were checked, but not in Quebec, where terms of sale
// must be offered in French first, nor in BC, Manitoba and Newfoundland and Labrador, which want the seller's own name (and
// the last two an address and phone number) even for small sales, and the owner keeps those private. The place is Cloudflare's estimate. Says why a visitor can't buy, or false when they can.
export function away(request) {
  const { country, regionCode } = request.cf || {};
  if (country === 'CA') return regionCode === 'QC' ? 'quebec' : ['BC', 'MB', 'NL'].includes(regionCode) ? 'province' : false;
  return country && country !== 'US' ? 'abroad' : false;
}
// The real site takes only a live Stripe key and a preview only a test key, so a mix-up closes the shop instead of selling wrongly.
export function stripeKey(request, env) {
  const key = env.STRIPE_KEY || '';
  return (isPreview(request) ? /^[rs]k_test_/ : /^[rs]k_live_/).test(key) ? key : null;
}
export async function stripe(key, path, form) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: form ? 'POST' : 'GET', body: form ? new URLSearchParams(form) : undefined,
    headers: { Authorization: 'Bearer ' + key, 'Stripe-Version': '2025-03-31.basil' }
  });
  const body = await r.json();
  if (!r.ok) throw new Error('Stripe: ' + (body.error && body.error.message || r.status));
  return body;
}

// The code is made now and noted on the payment in Stripe, where the owner can find it, but it opens nothing until it is paid for.
export function startCheckout(key, origin, item) {
  const it = SHOP[item], code = newCode();
  return stripe(key, 'checkout/sessions', {
    mode: 'payment', 'managed_payments[enabled]': 'true',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'cad',
    'line_items[0][price_data][unit_amount]': String(it.price),
    'line_items[0][price_data][tax_behavior]': 'exclusive',
    'line_items[0][price_data][product_data][name]': it.name,
    'line_items[0][price_data][product_data][tax_code]': TAX_CODE,
    'metadata[item]': item, 'metadata[code]': code,
    'payment_intent_data[metadata][item]': item, 'payment_intent_data[metadata][code]': code,
    success_url: origin + '/thanks?order={CHECKOUT_SESSION_ID}', cancel_url: origin + '/packs'
  });
}

export const rowId = async (code, live) => (live ? '' : 'test ') + await scramble(code);

// Turns a paid order into a working code and emails it once. Safe to run any number of times for the same order.
export async function finish(key, id, env, origin) {
  const s = await stripe(key, 'checkout/sessions/' + encodeURIComponent(id) + '?expand[]=payment_intent.latest_charge');
  const it = s.metadata && Object.hasOwn(SHOP, s.metadata.item) ? SHOP[s.metadata.item] : null, code = it && tidy(s.metadata.code);
  if (!code) return { why: 'unknown' };
  if (s.payment_status !== 'paid') return { why: s.status === 'complete' ? 'waiting' : 'unpaid' };
  const charge = s.payment_intent && s.payment_intent.latest_charge;
  if (charge && charge.refunded) return { why: 'refunded' };
  await ready(env.CODES);
  const saved = await env.CODES.prepare('INSERT OR IGNORE INTO codes (id, packs, allowed) VALUES (?, ?, ?)').bind(await rowId(code, s.livemode), it.packs.join('.'), USES).run();
  const to = s.customer_details && s.customer_details.email;
  let mailed = !!(env.MAIL_KEY && to); // the page and Stripe's webhook both come here, and only the first one sends
  if (saved.meta.changes) mailed = await mailCode(env, to, { code, name: it.packs.length > 1 ? 'all four avatar packs' : 'the ' + it.name, uses: USES, origin, live: s.livemode });
  return { code, item: s.metadata.item, packs: it.packs, mailed };
}

// Before there is a Stripe key, a preview skips the payment and gives one of these. They work on previews only.
const PRETEND = Object.keys(SHOP).map((item, i) => ({ item, code: 'CRAB-TEST' + (i + 2) + '-PACKS', packs: SHOP[item].packs }));
export const pretendOrder = item => PRETEND.find(p => p.item === item);
export const pretendCode = (request, code) => isPreview(request) ? PRETEND.find(p => p.code === code) : undefined;
