# Avatar packs and codes

- `js/avatar-packs.js` lists what is in each pack. Anything not listed is free. The avatar maker shows only free items, opened packs and whatever the child was wearing already. Games never check: saved avatars and lent outfits always show.
- `/unlock` is where a grown-up enters a code. `/unlock#CRAB-XXXXX-XXXXX` fills it in, and nothing is counted until they tap the button.
- `/codes` is the owner's page: make codes, look one up, add uses, turn one off. It isn't linked anywhere.
- `functions/api/unlock.js` and `functions/api/codes.js` run on Cloudflare Pages. They need a D1 database bound as `CODES` and a secret `CODES_PASSWORD` of at least 12 characters, in both Production and Preview. The table is made the first time `/codes` is opened. Set up on 2026-12-25 with one database, `crabcake-codes`, for both, so a code made on a preview also works on the live site, and its uses are counted together. A changed setting or password only takes effect with the next deployment.
- The database holds a scrambled copy of each code, its packs, the number of uses and the limit. Nothing about the family. A code can't be read back, so copy new ones when they are made. Never put a real code in this repository.
- An unlocked browser keeps `crabcake_packs_v1` and a cookie named `crabcake_packs`. The cookie comes from the server, because Safari deletes what a page saves by itself after a week without a visit. A browser that still has the cookie never uses up another use.
- The privacy page describes this. Change it first if any of this changes, and again before anything is sold.

Try it locally from the project folder: `npx wrangler pages dev . --d1 CODES --binding CODES_PASSWORD=correct-horse-battery`
