import type { RangeKey } from "./ranges.ts";

const nf1 = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("id-ID");

export const fmt1 = (v: number | null | undefined): string =>
  v == null || !Number.isFinite(v) ? "–" : nf1.format(v);

export const fmtInt = (v: number): string => nf0.format(v);

/** +0,4 / −1,2 / ±0,0 (minus tipografis, bukan tanda hubung). */
export function fmtDelta(v: number): string {
  if (!Number.isFinite(v)) return "–";
  const r = Math.round(v * 10) / 10;
  if (r === 0) return "±0,0";
  return `${r > 0 ? "+" : "−"}${nf1.format(Math.abs(r))}`;
}

const hm = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" });
const hms = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const dayMonth = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" });
const full = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export const fmtTime = (t: number | string) => hm.format(new Date(t));
export const fmtTimeSec = (t: number | string) => hms.format(new Date(t));
export const fmtDateTime = (t: number | string) => full.format(new Date(t));
const shortDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });
export const fmtShortDate = (t: number | string) => shortDate.format(new Date(t));

export function fmtAxisTime(t: number, range: RangeKey): string {
  return range === "7d" ? dayMonth.format(new Date(t)) : hm.format(new Date(t));
}

export function fmtTooltipTime(t: number, range: RangeKey): string {
  const d = new Date(t);
  if (range === "15m" || range === "1h") return hms.format(d);
  if (range === "7d") return `${dayMonth.format(d)}, ${hm.format(d)}`;
  return hm.format(d);
}

export function fmtAgo(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return "baru saja";
  if (s < 60) return `${s} dtk lalu`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} mnt lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  return `${Math.floor(h / 24)} hari lalu`;
}

export function fmtDuration(ms: number): string {
  const m = Math.max(1, Math.round(ms / 60_000));
  if (m < 60) return `${m} mnt`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} j ${rest} mnt` : `${h} jam`;
}
