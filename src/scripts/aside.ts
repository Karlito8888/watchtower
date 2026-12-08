// Fills src/components/Aside.astro from the latest `market:data` list (dispatched by the home
// table and by the coin page): no fetch of its own, so the aside never spends API quota.

import type { Market } from "../lib/coingecko";
import { money, percent } from "../lib/format";
import { getCurrency, getFavourites, getRecent, type PrefsChange } from "../lib/prefs";
import { neighbours, readMarket, versus } from "../lib/reading";

let data: Market[] = [];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const tone = (v: number | null | undefined) => (v == null || v === 0 ? "" : v > 0 ? "up" : "down");
const img = (m: Market) =>
  `<img src="${esc(m.image)}" width="20" height="20" alt="" loading="lazy" decoding="async">`;

/** SVG polyline points for `values` in a `w` × `h` box, sharing [lo, hi] when two lines are compared. */
function points(values: number[], w: number, h: number, lo: number, hi: number) {
  const span = hi - lo || 1;
  return values
    .map(
      (v, i) =>
        `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - lo) / span) * (h - 4)).toFixed(1)}`,
    )
    .join(" ");
}

function renderReading(root: HTMLElement) {
  const card = root.querySelector<HTMLElement>("[data-reading]")!;
  const r = readMarket(data);
  card.hidden = !r;
  if (!r) return;
  const q = (sel: string) => card.querySelector<HTMLElement>(sel)!;
  const [best] = r.best;
  const [worst] = r.worst;
  q("[data-say]").innerHTML =
    `<b>${r.mood}.</b> ${r.up} of ${r.total} coins are up over 24h, median move <span class="num ${tone(r.median)}">${percent(r.median)}</span>. ` +
    `Best: <b>${esc(best.name)}</b> <span class="num ${tone(best.price_change_percentage_24h_in_currency)}">${percent(best.price_change_percentage_24h_in_currency)}</span>, ` +
    `worst: <b>${esc(worst.name)}</b> <span class="num ${tone(worst.price_change_percentage_24h_in_currency)}">${percent(worst.price_change_percentage_24h_in_currency)}</span>.`;
  for (const [key, n] of [
    ["up", r.up],
    ["flat", r.flat],
    ["down", r.down],
  ] as const) {
    q(`[data-b-${key}]`).style.flex = `${n} 0 0`;
    q(`[data-n-${key}]`).textContent = `${n} ${key}`;
  }
  const list = (coins: Market[]) =>
    coins
      .map((m) => {
        const v = m.price_change_percentage_24h_in_currency;
        return `<li><a href="/coin/${esc(m.id)}" data-id="${esc(m.id)}"><span>${esc(m.name)}</span><span class="num ${tone(v)}">${percent(v)}</span></a></li>`;
      })
      .join("");
  q("[data-best]").innerHTML = list(r.best);
  q("[data-worst]").innerHTML = list(r.worst);
}

function renderCoin(root: HTMLElement, id: string) {
  const vsCard = root.querySelector<HTMLElement>("[data-versus]")!;
  const v = versus(data, id);
  vsCard.hidden = !v;
  if (v) {
    const q = (sel: string) => vsCard.querySelector<HTMLElement>(sel)!;
    const lo = Math.min(0, ...v.a, ...v.b);
    const hi = Math.max(0, ...v.a, ...v.b);
    q("[data-line-coin]").setAttribute("points", points(v.a, 268, 72, lo, hi));
    q("[data-line-ref]").setAttribute("points", points(v.b, 268, 72, lo, hi));
    const zero = q("[data-zero]");
    const y = points([0, 0], 268, 72, lo, hi).split(" ")[0].split(",")[1];
    zero.setAttribute("y1", y);
    zero.setAttribute("y2", y);
    q("[data-ref-name]").textContent = v.ref.name;
    q("[data-sym-coin]").textContent = v.coin.symbol.toUpperCase();
    q("[data-sym-ref]").textContent = v.ref.symbol.toUpperCase();
    for (const [sel, m] of [
      ["[data-chg-coin]", v.coin],
      ["[data-chg-ref]", v.ref],
    ] as const) {
      const c = m.price_change_percentage_7d_in_currency;
      q(sel).textContent = percent(c);
      q(sel).className = tone(c);
    }
    q("[data-verdict]").innerHTML =
      v.gap == null
        ? ""
        : `<b class="${tone(v.gap)}">${v.gap >= 0 ? "+" : "\u2212"}${Math.abs(v.gap).toFixed(2)} pts</b> ${v.gap >= 0 ? "ahead of" : "behind"} ${esc(v.ref.name)} this week.`;
  }

  const nbCard = root.querySelector<HTMLElement>("[data-neighbours]")!;
  const nb = neighbours(data, id);
  nbCard.hidden = !nb.length;
  nbCard.querySelector("[data-nb]")!.innerHTML = nb
    .map((m) => {
      const c = m.price_change_percentage_24h_in_currency;
      return `<li><a href="/coin/${esc(m.id)}" data-id="${esc(m.id)}"${m.id === id ? ' aria-current="page"' : ""}><span class="rk">#${m.market_cap_rank}</span>${img(m)}<span class="nm">${esc(m.name)}</span><span class="${tone(c)}">${percent(c)}</span></a></li>`;
    })
    .join("");
}

function renderWatch(root: HTMLElement, here: string | undefined) {
  const card = root.querySelector<HTMLElement>("[data-watch]")!;
  const byId = new Map(data.map((m) => [m.id, m]));
  const vs = getCurrency();
  const favs = [...getFavourites()].flatMap((id) => byId.get(id) ?? []);
  favs.sort((a, b) => a.market_cap_rank - b.market_cap_rank);
  card.querySelector("[data-wl]")!.innerHTML = favs
    .map((m) => {
      const c = m.price_change_percentage_24h_in_currency;
      const p = m.sparkline_in_7d?.price ?? [];
      const line =
        p.length > 1
          ? `<svg class="${tone(p.at(-1)! - p[0])}" viewBox="0 0 64 22" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points(p, 64, 22, Math.min(...p), Math.max(...p))}"/></svg>`
          : "<span></span>";
      return `<li><a href="/coin/${esc(m.id)}" data-id="${esc(m.id)}">${img(m)}<span class="nm">${esc(m.symbol.toUpperCase())}</span>${line}<span class="px">${money(m.current_price, vs)}<small class="${tone(c)}">${percent(c)}</small></span></a></li>`;
    })
    .join("");
  card.querySelector<HTMLElement>("[data-wl-empty]")!.hidden = favs.length > 0;
  const recent = getRecent().flatMap((id) => (id === here ? [] : (byId.get(id) ?? [])));
  card.querySelector<HTMLElement>("[data-recent]")!.hidden = !recent.length;
  card.querySelector("[data-recent-list]")!.innerHTML = recent
    .map((m) => `<li><a href="/coin/${esc(m.id)}">${esc(m.name)}</a></li>`)
    .join("");
  card.hidden = false;
}

function render() {
  const root = document.querySelector<HTMLElement>("[data-aside]");
  if (!root || !data.length) return;
  const here = document.querySelector<HTMLElement>("[data-coin]")?.dataset.coin;
  if (root.dataset.aside === "home") renderReading(root);
  else if (here) renderCoin(root, here);
  renderWatch(root, here);
}

document.addEventListener("market:data", (e) => {
  data = (e as CustomEvent<Market[]>).detail;
  render();
});
document.addEventListener("prefs:change", (e) => {
  const { key } = (e as CustomEvent<PrefsChange>).detail;
  // A currency change refetches: the next `market:data` repaints with the right prices.
  if (key === "favourites" || key === "recent") render();
});
document.addEventListener("astro:page-load", () => {
  render();
  const root = document.querySelector<HTMLElement>("[data-aside]");
  if (!root) return;
  // Hovering a coin here flares its point in the constellation, like hovering its table row.
  const focus = (id: string | null) =>
    document.dispatchEvent(new CustomEvent<string | null>("market:focus", { detail: id }));
  root.addEventListener("pointerover", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("a[data-id]");
    if (a) focus(a.dataset.id!);
  });
  root.addEventListener("pointerout", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("a[data-id]");
    if (a && !a.contains(e.relatedTarget as Node | null)) focus(null);
  });
});
