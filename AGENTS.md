# watchtower

## Commands

- `vp run dev` serves http://localhost:4350 (port in the package script) as a detached daemon; end it with `vp exec astro dev stop`.
- `vp run gate` runs `astro check`, `vp check` (Oxfmt, Oxlint type-aware, from `vite.config.ts`) and `astro build`: what CI runs. `.astro` files are covered by `astro check` only.
- Deploy: Cloudflare Workers Builds, one build per Worker on each push to `main`; settings in the dashboard, Settings > Build.
  - `watchtower` (account charmaweb11, `SITE_DOMAIN` unset, so `charmaweb.com`): build `vp run gate`, deploy `vpx wrangler deploy`.
  - `watchtower-charlesbourgault` (account cb.dweb49): build variable `SITE_DOMAIN=charlesbourgault.com`, deploy `vpx wrangler deploy --env charlesbourgault`.
- `site` in `astro.config.mjs` drives the canonical, `robots.txt` and the footer credit.

## Data

- CoinGecko's public API is called from the browser: each visitor spends their own IP quota (about 10 to 30 calls per minute).
- `src/lib/coingecko.ts` caches every response in `sessionStorage` (60 s markets and global, 5 min charts) and throws `RateLimitError`.
- `/coin/[id]` pages are pre-rendered at build time for the top 250 of that moment (`getStaticPaths` does one server-side call). The user timer `watchtower-rebuild.timer` (05:17 UTC) posts both Workers' deploy hooks daily so the set follows the market. A coin outside the top 250 lands on `src/pages/404.astro`.

## Conventions

- Row image and name morph into the coin page header through `<ClientRouter />` view transitions (`view-transition-name: coin-<id>`).
- `src/lib/format.ts`: percentages always carry two decimals and a true minus sign (U+2212); currency amounts use compact form with two decimals, so table columns line up.
- The aside (`src/lib/reading.ts`, pure, tested in `reading.test.ts`) is filled from the latest `market:data`, never its own fetch; `coin.ts` dispatches `market:data` so the aside reuses its one call.
- The ATH is a dashed price line on the coin chart only when it happened inside the range on screen.
- Without WebGL 2 the constellation block shows a static CSS gradient; `src/scripts/webgl-gate.ts` owns the pause button.
- `PRODUCT.md` and `.impeccable/surfaces/` hold the product truth and the coin page direction contract for the `impeccable` design skill: read them when changing a screen.
