import type { MetricKey, SeriesPoint, Tone } from "./types.ts";

export interface Thresholds {
  tempMin: number;
  tempMax: number;
  humMin: number;
  humMax: number;
}

/** Titik embun (°C), rumus Magnus. Permukaan di bawah suhu ini akan berembun. */
export function dewPoint(t: number, rh: number): number {
  if (rh <= 0) return Number.NaN;
  const a = 17.62;
  const b = 243.12;
  const g = Math.log(rh / 100) + (a * t) / (b + t);
  return (b * g) / (a - g);
}

/** Kelembapan absolut (g/m³): massa uap air sebenarnya di udara. */
export function absoluteHumidity(t: number, rh: number): number {
  return (6.112 * Math.exp((17.67 * t) / (t + 243.5)) * rh * 2.1674) / (273.15 + t);
}

/** Selisih di luar batas yang dianggap kritis (bukan sekadar peringatan). */
const CRITICAL_MARGIN: Record<MetricKey, number> = { temperature: 3, humidity: 10 };

export interface Status {
  tone: Tone;
  label: string;
}

export function limitsOf(metric: MetricKey, th: Thresholds): [number, number] {
  return metric === "temperature" ? [th.tempMin, th.tempMax] : [th.humMin, th.humMax];
}

export function metricStatus(metric: MetricKey, value: number, th: Thresholds): Status {
  const [lo, hi] = limitsOf(metric, th);
  const margin = CRITICAL_MARGIN[metric];
  if (value > hi) return { tone: value - hi > margin ? "critical" : "warning", label: "Di atas batas" };
  if (value < lo) return { tone: lo - value > margin ? "critical" : "warning", label: "Di bawah batas" };
  return { tone: "good", label: "Normal" };
}

export function comfort(t: number, rh: number, th: Thresholds): Status & { detail: string } {
  const issues: string[] = [];
  if (t > th.tempMax) issues.push("panas");
  if (t < th.tempMin) issues.push("dingin");
  if (rh > th.humMax) issues.push("lembap");
  if (rh < th.humMin) issues.push("kering");
  if (issues.length === 0) return { tone: "good", label: "Nyaman", detail: "Suhu & kelembapan dalam batas" };
  const worst = [metricStatus("temperature", t, th), metricStatus("humidity", rh, th)].some((s) => s.tone === "critical");
  const label = issues.map((s) => s[0].toUpperCase() + s.slice(1)).join(" & ");
  return { tone: worst ? "critical" : "warning", label, detail: "Di luar ambang yang diatur" };
}

export interface BreachEvent {
  metric: MetricKey;
  kind: "high" | "low";
  start: number;
  end: number;
  /** nilai terekstrem selama kejadian */
  peak: number;
  ongoing: boolean;
}

/**
 * Cari periode saat rata-rata bucket keluar batas. Bucket berurutan
 * (celah <= 2 bucket) digabung menjadi satu kejadian.
 */
export function findBreaches(points: SeriesPoint[], th: Thresholds, bucketMs: number): BreachEvent[] {
  const events: BreachEvent[] = [];
  const last = points.at(-1);

  for (const metric of ["temperature", "humidity"] as const) {
    const [lo, hi] = limitsOf(metric, th);
    let current: BreachEvent | null = null;

    for (const p of points) {
      const avg = metric === "temperature" ? p.tempAvg : p.humAvg;
      const kind = avg > hi ? "high" : avg < lo ? "low" : null;
      const extreme =
        metric === "temperature" ? (kind === "high" ? p.tempMax : p.tempMin) : kind === "high" ? p.humMax : p.humMin;

      if (kind && current && current.kind === kind && p.t - current.end <= 2 * bucketMs) {
        current.end = p.t + bucketMs;
        current.peak = kind === "high" ? Math.max(current.peak, extreme) : Math.min(current.peak, extreme);
      } else if (kind) {
        if (current) events.push(current);
        current = { metric, kind, start: p.t, end: p.t + bucketMs, peak: extreme, ongoing: false };
      } else if (current) {
        events.push(current);
        current = null;
      }
    }
    if (current) {
      current.ongoing = last !== undefined && current.end >= last.t + bucketMs;
      events.push(current);
    }
  }
  return events.sort((a, b) => b.start - a.start);
}

export interface RangeStats {
  min: number;
  max: number;
  avg: number;
  first: number;
  last: number;
  samples: number;
}

export function rangeStats(points: SeriesPoint[], metric: MetricKey): RangeStats | null {
  if (points.length === 0) return null;
  const t = metric === "temperature";
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let samples = 0;
  for (const p of points) {
    min = Math.min(min, t ? p.tempMin : p.humMin);
    max = Math.max(max, t ? p.tempMax : p.humMax);
    sum += (t ? p.tempAvg : p.humAvg) * p.samples;
    samples += p.samples;
  }
  const first = points[0];
  const last = points[points.length - 1];
  return {
    min,
    max,
    avg: sum / samples,
    first: t ? first.tempAvg : first.humAvg,
    last: t ? last.tempAvg : last.humAvg,
    samples,
  };
}
