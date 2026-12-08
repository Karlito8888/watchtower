# AGENTS.md — watchtower

Crypto market dashboard: top 250 coins, sparklines, per-coin price chart. Portfolio piece,
live at `https://watchtower.charmaweb.com` (Philippine audience, credit CharmaWeb) and
`https://watchtower.charlesbourgault.com` (French audience, credit Charles Bourgault).

## What is NOT here

| What | Where |
|---|---|
| General working rules, docs ladder, git, explicit agreement | `~/.omp/agent/RULES.md` |
| Workstation, code graphs, workflows | `~/.omp/agent/AGENTS.md` |
| Project identity, deploy identities and structural decisions | `~/.omp/agent/bank/watchtower.md` |

## Stack

Astro 7 static output, Vite+ (`vp`, Bun underneath), TypeScript, no UI framework. `lightweight-charts` (TradingView)
for the coin chart, `motion` for counters, FLIP reorders and draw-ins, `three` for the market
constellation. Self-hosted Inter via the Astro fonts API. Astro `<ClientRouter />` drives view
transitions (row image and name morph into the coin page header via `view-transition-name:
coin-<id>`), so every page script initialises on `astro:page-load`, is idempotent, and
disposes on `astro:before-swap`. Every animation is skipped under `prefers-reduced-motion`.

## Data

CoinGecko public API, called from the browser, no API key: each visitor spends their own IP
quota (about 10 to 30 calls per minute). `src/lib/coingecko.ts` is the only place that knows
URLs, caches every response in `sessionStorage` (60 s markets and global, 5 min charts) and
throws `RateLimitError`. A CoinGecko 429 carries no CORS headers, so the browser reports it as
a network `TypeError`: the client treats any fetch rejection as a rate limit on purpose.

`/coin/[id]` pages are pre-rendered at build time for the top 250 of that moment
(`getStaticPaths` does one server-side call). The GitHub Actions workflow rebuilds daily so the
set follows the market. A coin outside the top 250 lands on `src/pages/404.astro`.

## Layout

- `src/layouts/Base.astro`: head, sticky header with the Markets link, the data freshness line
  (`Updated N s ago`, fed by `data:fresh` from `src/lib/coingecko.ts`, reset on each navigation),
  the currency `<select>` and the theme toggle, footer. The theme is applied inline before first paint.
- `src/lib/prefs.ts`: currency, favourites, recently viewed coins (6, pushed by each coin page) and
  theme in `localStorage`; every setter dispatches `prefs:change` on `document`, pages listen and re-render.
- `src/lib/format.ts`: percentages always carry two decimals and a true minus sign (U+2212),
  currency amounts in compact form two decimals, so table columns line up.
- `src/pages/index.astro` + `src/scripts/market.ts`: global strip, toolbar, table. View state
  (query, tab, sort, top N) lives in module scope, never in storage. Every cell carries a
  `c-<column>` class; four tiers drop columns by usefulness, as container queries on the table's
  column (`board`: 1350, 1160, 985, 730 px), and under 730 px each row is a two-line grid card with
  no `<thead>`, the toolbar sort `<select>` replaces the headers. `/` focuses the search.
- `src/components/Aside.astro` + `src/scripts/aside.ts` + `src/lib/reading.ts` (pure, tested in
  `reading.test.ts`): context rail filled from the latest `market:data`, never its own fetch. Home:
  market reading (generated sentence, breadth, best and worst 24h, stablecoins left out) and
  watchlist (favourites with sparklines, recently viewed). Coin page: against Bitcoin over 7 days
  (Ethereum on Bitcoin's page, from the sparklines), rank neighbours, watchlist. From 1200 px it
  sticks beside the table (which then shows 6 data columns), below it sits above the table.
- `src/pages/coin/[id].astro` + `src/scripts/coin.ts`: static shell from build-time props; price
  band with the 24h range, chart with the returns ribbon (1h to 1y) attached, Market, Supply and
  Records sheets, all filled client-side. The ATH is a dashed price line only when it happened
  inside the range on screen. `coin.ts` dispatches `market:data` so the aside reuses its one call.
- `src/scripts/fx.ts`: the motion helpers shared by both pages (`reduced`, `countTo`, `pop`,
  `vtName`).
- `src/components/Constellation.astro` + `src/scripts/constellation-boot.ts` +
  `src/scripts/constellation.ts`: three.js `Points` scene above the banner, one point per coin
  (Vogel spiral by rank, size from log market cap, colour from 24h change). Interactive: hover
  or tap picks a point (tooltip, row highlight), drag spins, wheel or pinch zooms, double-tap
  resets, click dives the camera then navigates to the coin. `src/scripts/webgl-gate.ts` starts
  it only with WebGL 2, without reduced motion, after load and idle, and owns the pause button.
  Without it the block shows a static CSS gradient.
- Table, aside and scene talk only through `document` events: `market:data` (all coins),
  `market:visible` (ids the table currently shows; others dim), `market:focus` (hovered row or
  aside coin id, or null; the point flares), `scene:focus` (picked point id or null; the row gets
  `.is-focus`).
- `src/styles/global.css`: colour tokens (`--bg --surface --border --fg --muted --accent --up
  --down`) with a light variant under `html[data-theme="light"]`, the type scale (`--text-xs` to
  `--text-3xl`) and `--hair` for rules inside a card; components use only tokens.
- `PRODUCT.md` and `.impeccable/surfaces/`: product truth and the coin page direction contract
  for the `impeccable` design skill.

## Commands

```sh
vp run dev       # http://localhost:4350, Astro 7 daemonises: `vpx astro dev stop` to end it
vp run gate     # astro check + vp check + astro build, what CI runs
```

`vp check` formats with Oxfmt and lints with Oxlint (type-aware, from `vite.config.ts`);
`.astro` files are covered by `astro check` only. Never `vp dev` / `vp build` here: they start
bare Vite, Astro runs through the package scripts.

Deploy: push to `main`. `deploy.yml` builds twice: the gate build (`SITE_DOMAIN` unset, so
`charmaweb.com`) goes to Worker `watchtower` with repo secret `CLOUDFLARE_API_TOKEN` and variable
`CLOUDFLARE_ACCOUNT_ID`, same as `abaddon`; then `SITE_DOMAIN=charlesbourgault.com vp run build`
goes to `wrangler deploy --env charlesbourgault` (Worker `watchtower-charlesbourgault`) with
secret `CHARLESBOURGAULT_CLOUDFLARE_API_TOKEN` and variable `CHARLESBOURGAULT_CLOUDFLARE_ACCOUNT_ID`.
`site` (`astro.config.mjs`) drives the canonical, `robots.txt` and the footer credit.
