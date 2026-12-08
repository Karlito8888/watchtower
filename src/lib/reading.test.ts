import { describe, expect, it } from "vite-plus/test";
import type { Market } from "./coingecko";
import { percent } from "./format";
import { neighbours, readMarket, versus } from "./reading";

const coin = (id: string, rank: number, h24: number | null, extra: Partial<Market> = {}) =>
  ({
    id,
    symbol: id.slice(0, 3),
    name: id,
    market_cap_rank: rank,
    price_change_percentage_24h_in_currency: h24,
    price_change_percentage_7d_in_currency: null,
    sparkline_in_7d: { price: [] },
    ...extra,
  }) as unknown as Market;

describe("readMarket", () => {
  it("leaves stablecoins and missing changes out of breadth and extremes", () => {
    const r = readMarket([
      coin("a", 1, 5),
      coin("b", 2, -2),
      coin("c", 3, -8),
      coin("tether", 4, 0.01, { symbol: "usdt" }),
      coin("d", 5, null),
    ])!;
    expect([r.up, r.down, r.flat, r.total]).toEqual([1, 2, 0, 3]);
    expect(r.median).toBe(-2);
    expect(r.best[0].id).toBe("a");
    expect(r.worst[0].id).toBe("c");
    expect(r.mood).toBe("Mostly down");
  });

  it("averages the two middle moves on an even count", () => {
    expect(
      readMarket([coin("a", 1, 4), coin("b", 2, 2), coin("c", 3, 1), coin("d", 4, 3)])!.median,
    ).toBe(2.5);
  });

  it("returns null when nothing has a 24h change", () => {
    expect(readMarket([coin("a", 1, null)])).toBeNull();
  });
});

describe("neighbours", () => {
  const list = Array.from({ length: 10 }, (_, i) => coin(`c${i + 1}`, i + 1, 0));

  it("centres the coin when it can", () => {
    expect(neighbours(list, "c5").map((m) => m.market_cap_rank)).toEqual([3, 4, 5, 6, 7]);
  });

  it("shifts the window inward at both ends", () => {
    expect(neighbours(list, "c1").map((m) => m.market_cap_rank)).toEqual([1, 2, 3, 4, 5]);
    expect(neighbours(list, "c10").map((m) => m.market_cap_rank)).toEqual([6, 7, 8, 9, 10]);
  });

  it("is empty for a coin outside the list", () => {
    expect(neighbours(list, "nope")).toEqual([]);
  });
});

describe("versus", () => {
  const btc = coin("bitcoin", 1, 0, {
    sparkline_in_7d: { price: [100, 90] },
    price_change_percentage_7d_in_currency: -10,
  });
  const eth = coin("ethereum", 2, 0, {
    sparkline_in_7d: { price: [50, 55] },
    price_change_percentage_7d_in_currency: 10,
  });

  it("rebases both paths and measures the gap against Bitcoin", () => {
    const v = versus([btc, eth], "ethereum")!;
    expect(v.ref.id).toBe("bitcoin");
    expect(v.a[1]).toBeCloseTo(10);
    expect(v.b[1]).toBeCloseTo(-10);
    expect(v.gap).toBe(20);
  });

  it("compares Bitcoin with Ethereum", () => {
    expect(versus([btc, eth], "bitcoin")!.ref.id).toBe("ethereum");
  });
});

describe("percent", () => {
  it("keeps two decimals and a true minus sign so columns align", () => {
    expect(percent(-1.6)).toBe("\u22121.60%");
    expect(percent(0.5)).toBe("+0.50%");
  });
});
