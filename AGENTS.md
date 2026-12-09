# watchtower

## Commands

- `vp run dev` serves http://localhost:4350 (port in the package script) as a detached daemon; end it with `vp exec astro dev stop`.
- `vp run gate` runs `astro check`, `vp check` (Oxfmt, Oxlint type-aware, from `vite.config.ts`) and `astro build`: what CI runs. `.astro` files are covered by `astro check` only.
- Deploy: a push to `main` runs `deploy.yml`, which builds twice.
  - Gate build (`SITE_DOMAIN` unset, so `charmaweb.com`): Worker `watchtower`, secret `CLOUDFLARE_API_TOKEN`, variable `CLOUDFLARE_ACCOUNT_ID` (same as `abaddon`).
  - Then `SITE_DOMAIN=charlesbourgault.com vp run build` goes to `wrangler deploy --env charlesbourgault`.
  - That Worker is `watchtower-charlesbourgault`, with secret `CHARLESBOURGAULT_CLOUDFLARE_API_TOKEN` and variable `CHARLESBOURGAULT_CLOUDFLARE_ACCOUNT_ID`.
- `site` in `astro.config.mjs` drives the canonical, `robots.txt` and the footer credit.

## Data

- CoinGecko's public API is called from the browser: each visitor spends their own IP quota (about 10 to 30 calls per minute).
- `src/lib/coingecko.ts` caches every response in `sessionStorage` (60 s markets and global, 5 min charts) and throws `RateLimitError`.
- `/coin/[id]` pages are pre-rendered at build time for the top 250 of that moment (`getStaticPaths` does one server-side call). The GitHub Actions workflow rebuilds daily so the set follows the market. A coin outside the top 250 lands on `src/pages/404.astro`.

## Conventions

- Row image and name morph into the coin page header through `<ClientRouter />` view transitions (`view-transition-name: coin-<id>`).
- `src/lib/format.ts`: percentages always carry two decimals and a true minus sign (U+2212); currency amounts use compact form with two decimals, so table columns line up.
- The aside (`src/lib/reading.ts`, pure, tested in `reading.test.ts`) is filled from the latest `market:data`, never its own fetch; `coin.ts` dispatches `market:data` so the aside reuses its one call.
- The ATH is a dashed price line on the coin chart only when it happened inside the range on screen.
- Without WebGL 2 the constellation block shows a static CSS gradient; `src/scripts/webgl-gate.ts` owns the pause button.
- `PRODUCT.md` and `.impeccable/surfaces/` hold the product truth and the coin page direction contract for the `impeccable` design skill: read them when changing a screen.
