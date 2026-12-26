# Avatar packs and codes

- `js/avatar-packs.js` lists what is in each pack. Anything not listed is free. In the avatar maker a child can wear free items, opened packs and whatever they were wearing already. The rest is shown last in each group, dimmed with a lock, and leads to `/packs#<pack>`. `functions/api/locks.js` keeps the locked items, and the pack buttons in the maker and the home page's avatar section, away from visitors in Quebec, which bans advertising aimed at children under 13. `/packs` sells only in Canada and the United States, and not in Quebec, where terms of sale must be offered in French first, or in BC, Manitoba and Newfoundland and Labrador, which want the seller's personal name or contact details shown (`away` in `functions/api/_shop.js`). Codes still work everywhere. `/pack-terms` holds the license: California and Maryland want buyers told, apart from other terms, that a digital item is licensed and not owned, so keep that line and its link next to the buy buttons. Games never check: saved avatars and lent outfits always show.
- `/unlock` is where a grown-up enters a code. `/unlock#CRAB-XXXXX-XXXXX` fills it in, and nothing is counted until they tap the button.
- `/codes` is the owner's page: make codes, look one up, add uses, turn one off. It isn't linked anywhere.
- `functions/api/unlock.js` and `functions/api/codes.js` run on Cloudflare Pages. They need a D1 database bound as `CODES` and a secret `CODES_PASSWORD` of at least 12 characters, in both Production and Preview. The table is made the first time `/codes` is opened. Set up on 2026-12-25 with one database, `crabcake-codes`, for both, so a code made on a preview also works on the live site, and its uses are counted together. A changed setting or password only takes effect with the next deployment.
- The database holds a scrambled copy of each code, its packs, the number of uses and the limit. Nothing about the family. A code can't be read back, so copy new ones when they are made. Never put a real code in this repository.
- An unlocked browser keeps `crabcake_packs_v1` and a cookie named `crabcake_packs`. The cookie comes from the server, because Safari deletes what a page saves by itself after a week without a visit. A browser that still has the cookie never uses up another use.
- The privacy page describes this. Change it first if any of this changes, and again before anything is sold.

Try it locally from the project folder: `npx wrangler pages dev . --d1 CODES --binding CODES_PASSWORD=correct-horse-battery`

## Selling packs

- `/packs` is the shop, linked from the menus, the footers, the home page and the avatar maker, never from a game. Prices and buy buttons are only on `/packs` itself. A buy button posts to `functions/api/checkout.js`, which sends the buyer to Stripe's own page. Stripe then returns them to `/thanks`, which shows their code. No Stripe code runs on this site.
- Prices and pack contents are in `functions/api/_shop.js`, in cents before tax. "All four" opens today's four packs, not later ones.
- Stripe Managed Payments must be on in the Stripe account. Stripe is then the seller on the receipt and handles sales tax.
- Settings in Cloudflare Pages, both saved as secrets, and each needs a new deployment:
  - `STRIPE_KEY`: a test key in Preview, a live key in Production. A key of the wrong kind closes the shop. It needs to read and write Checkout Sessions and read payments and charges.
  - `STRIPE_WEBHOOK`: the signing secret of a webhook to `https://crabcake.kids/api/stripe` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded`. It makes the code work even if the buyer closes the page, and turns the code off after a full refund. `/thanks` works without it.
- `MAIL_KEY` (optional secret): a Resend key that may only send. With it, `functions/api/_mail.js` emails the buyer their code once, from hello@crabcake.kids. The address comes from Stripe and is never saved on our side. Without it, or if sending fails, the code is still on `/thanks`.
- To change how emails look, see `docs/emails.md`.
- With no key, the live site says packs aren't for sale yet, and a preview skips the payment and gives a pretend code that works on previews only.
- Codes bought with a test card are saved with `test ` in front, so they never open anything on the live site.
- A buyer who lost their code: find the payment in Stripe. The code is in its metadata.
- `/support` lets a grown-up give $3, $5, $10 or $20 (`functions/api/support.js`). It is a plain Stripe payment without Managed Payments and gives no code. It is linked from the menus, the footers, `/packs` and the end of the home page, which the home menu jumps to. Stripe lets us call it support or a tip, but not a donation, which needs a specific charitable purpose.
- To close the shop, remove `STRIPE_KEY` from Production and deploy again.

## Refunds

The pack page promises a refund within 14 days if the code hasn't been used. Before refunding, look the code up on `/codes`; the payment in Stripe lists it. A full refund turns the code off, a partial one doesn't, and neither closes a pack that is already open in a browser. Stripe can also approve refunds itself, because Link is the seller.
