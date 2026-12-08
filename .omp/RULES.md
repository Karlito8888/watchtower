# watchtower: hard requirements

- Commands: `vp run dev`, `vp run gate` (astro check + vp check + astro build, what CI runs).
  Never `vp dev` or `vp build` here: they start bare Vite, Astro runs through the package scripts.
- CoinGecko is called from the browser with no API key. `src/lib/coingecko.ts` is the only
  place that knows its URLs. Any fetch rejection is treated as a rate limit on purpose
  (a 429 carries no CORS headers): do not "fix" that.
- Every page script initialises on `astro:page-load`, is idempotent, and disposes on
  `astro:before-swap`. Every animation is skipped under `prefers-reduced-motion`.
- Components use only the tokens of `src/styles/global.css`; the theme is applied inline before
  first paint.
- The table, the aside and the constellation scene talk only through `document` events
  (`market:data`, `market:visible`, `market:focus`, `scene:focus`); the aside never fetches.
  Table view state lives in module scope, never in storage; every `src/lib/prefs.ts` setter
  dispatches `prefs:change`.
- Deploy is a push to `main`. Two Cloudflare accounts are involved: the `watchtower` Worker
  uses `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`, the `watchtower-charlesbourgault`
  Worker uses the `CHARLESBOURGAULT_`-prefixed pair. Never cross them.
