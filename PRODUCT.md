# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: prospects and recruiters evaluating the builder's craft (Charles Bourgault for the French
audience, CharmaWeb for the Philippine audience). They open the site from a portfolio link, judge
it in a few minutes, on desktop or phone. The crypto market is demonstration material; visitors
who actually follow crypto are welcome as demo users, not the target.

## Product Purpose

A live crypto market dashboard: the top 250 coins by market cap, global market figures, a 3D market
constellation, and one page per coin with an interactive price chart and market statistics.
Success: a visitor leaves convinced the builder ships precise, fast, polished interfaces on real
data.

## Positioning

Real live data, no backend, no API key: every visitor's browser calls CoinGecko directly, so the
whole product is a static site that still feels live. The constellation and the table are one
linked view of the same market.

## Operating Context

Reached from `charmaweb.com/work/watchtower` and `charlesbourgault.com/projets/watchtower/`.
Two deployments of one build: `watchtower.charmaweb.com` and `watchtower.charlesbourgault.com`;
only the footer credit and canonical host differ. Interface language is English.

## Capabilities and Constraints

- Data: CoinGecko public API from the browser. The rate limit locks after about 10 calls in a
  burst, so new features compute from data already loaded (markets with 7-day sparklines and
  1h/24h/7d/30d/1y changes, global figures, per-coin market chart). No extra endpoint per page.
- Coin pages are pre-rendered daily for the top 250; a coin outside it lands on the 404 page.
- Preferences: currency (USD, EUR, PHP), dark and light themes, favourites, all in the browser.
- Smart aside, on the home page and on coin pages, with page-specific content: a market reading
  computed locally (breadth, top movers, BTC weight, a generated one-line summary) above the
  visitor's watchlist (favourites with sparklines, recently viewed coins). On coin pages: the
  coin against BTC, rank neighbours, distance to its all-time high.
- Coin pages carry no description, categories or external links (declined: one extra call per page).

## Brand Commitments

Name Watchtower. Kept as they are: the home page 3D constellation, the indigo accent with the
current up green and down red, the Inter typeface, dark and light themes, the current table
columns.

## Evidence on Hand

Live CoinGecko data only. No testimonials, users, metrics or press exist; none may be invented.

## Product Principles

- Precision is the brand: every number aligned, formatted and sourced.
- Live but frugal: every API call is the visitor's own quota.
- One market, linked views: table, constellation and aside react to the same data.
- Motion serves reading and is skipped under reduced motion.

## Accessibility & Inclusion

Keyboard reachable controls, visible focus, `prefers-reduced-motion` honoured everywhere, colour
never the only carrier of up or down (signed percentages).
