// Market context computed from the markets list already on the page: no extra API call.

import type { Market } from "./coingecko";

const STABLES = new Set(
  "usdt usdc dai busd tusd usdd fdusd usde pyusd usds frax lusd gusd usdp eurc eurt ust".split(" "),
);
export const isStable = (m: Pick<Market, "symbol" | "name">) =>
  STABLES.has(m.symbol.toLowerCase()) || /usd/i.test(m.name);

const h24 = (m: Market) => m.price_change_percentage_24h_in_currency;

export type Reading = {
  up: number;
  down: number;
  flat: number;
  total: number;
  median: number;
  best: Market[];
  worst: Market[];
  mood: string;
};

/** Breadth, median move and extremes over 24h, stablecoins left out (they would read as "flat"). */
export function readMarket(all: readonly Market[]): Reading | null {
  const ranked = all
    .filter((m) => !isStable(m) && h24(m) != null)
    .sort((a, b) => h24(b)! - h24(a)!);
  const total = ranked.length;
  if (!total) return null;
  const up = ranked.filter((m) => h24(m)! > 0).length;
  const down = ranked.filter((m) => h24(m)! < 0).length;
  const mid = total >> 1;
  const median = total % 2 ? h24(ranked[mid])! : (h24(ranked[mid - 1])! + h24(ranked[mid])!) / 2;
  const share = up / total;
  const mood =
    share >= 0.7
      ? "Broad rally"
      : share >= 0.55
        ? "Mostly up"
        : share <= 0.3
          ? "Broad sell-off"
          : share <= 0.45
            ? "Mostly down"
            : "Mixed market";
  return {
    up,
    down,
    flat: total - up - down,
    total,
    median,
    best: ranked.slice(0, 3),
    worst: ranked.slice(-3).reverse(),
    mood,
  };
}

/** The coin and the coins ranked around it, `span` on each side, shifted inward at the ends of the list. */
export function neighbours(all: readonly Market[], id: string, span = 2): Market[] {
  const list = all.filter((m) => m.market_cap_rank != null);
  list.sort((a, b) => a.market_cap_rank - b.market_cap_rank);
  const i = list.findIndex((m) => m.id === id);
  if (i < 0) return [];
  const size = 2 * span + 1;
  const start = Math.max(0, Math.min(i - span, list.length - size));
  return list.slice(start, start + size);
}

/**
 * The coin's last 7 days against Bitcoin (Ethereum on Bitcoin's own page), both rebased to the
 * percentage change from their first sparkline point. `gap` is the difference in 7d change, in points.
 */
export function versus(all: readonly Market[], id: string) {
  const coin = all.find((m) => m.id === id);
  const ref = all.find((m) => m.id === (id === "bitcoin" ? "ethereum" : "bitcoin"));
  const a = coin?.sparkline_in_7d?.price;
  const b = ref?.sparkline_in_7d?.price;
  if (!coin || !ref || !a || !b || a.length < 2 || b.length < 2 || !a[0] || !b[0]) return null;
  const rebase = (p: number[]) => p.map((v) => (v / p[0] - 1) * 100);
  const ca = coin.price_change_percentage_7d_in_currency;
  const cb = ref.price_change_percentage_7d_in_currency;
  return { coin, ref, a: rebase(a), b: rebase(b), gap: ca != null && cb != null ? ca - cb : null };
}
