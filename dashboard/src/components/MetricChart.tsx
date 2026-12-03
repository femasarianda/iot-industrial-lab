import { LineChart as LineChartIcon, type LucideIcon } from "lucide-react";
import { memo, useMemo } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt1, fmtAxisTime, fmtInt, fmtTooltipTime } from "../lib/format.ts";
import type { RangeStats } from "../lib/metrics.ts";
import { describeBucket, RANGES, type RangeKey } from "../lib/ranges.ts";
import type { MetricKey, SeriesPoint } from "../lib/types.ts";
import { useIsMobile } from "../hooks/useMediaQuery.ts";
import { Card, CardHeader, cn, EmptyState, Stat } from "./ui.tsx";

interface Datum {
  t: number;
  avg: number | null;
  band: [number, number] | null;
  samples: number;
}

const HEIGHT = 240;
const HEIGHT_MOBILE = 200;

/** Bucket yang hilang (collector mati) disisipi null agar garis terputus, bukan menyambung palsu. */
function toChartData(points: SeriesPoint[], metric: MetricKey, bucketMs: number): Datum[] {
  const isTemp = metric === "temperature";
  const out: Datum[] = [];
  let prevT: number | null = null;
  for (const p of points) {
    if (prevT !== null && p.t - prevT > 2.5 * bucketMs) {
      out.push({ t: prevT + bucketMs, avg: null, band: null, samples: 0 });
    }
    out.push({
      t: p.t,
      avg: isTemp ? p.tempAvg : p.humAvg,
      band: isTemp ? [p.tempMin, p.tempMax] : [p.humMin, p.humMax],
      samples: p.samples,
    });
    prevT = p.t;
  }
  return out;
}

/** Skala Y mengikuti data; ambang ikut ditampilkan hanya bila cukup dekat agar data tidak "gepeng". */
function yDomain(stats: RangeStats | null, limits: [number, number], metric: MetricKey): [number, number] {
  if (!stats) return metric === "humidity" ? [0, 100] : [0, 40];
  let lo = stats.min;
  let hi = stats.max;
  const span = Math.max(hi - lo, metric === "temperature" ? 1 : 2);
  for (const v of limits) {
    if (v < lo && lo - v <= span) lo = v;
    if (v > hi && v - hi <= span) hi = v;
  }
  const pad = Math.max((hi - lo) * 0.12, 0.3);
  let min = Math.floor(lo - pad);
  let max = Math.ceil(hi + pad);
  if (metric === "humidity") {
    min = Math.max(0, min);
    max = Math.min(100, max);
  }
  return [min, max];
}

const TICK_STEP: Record<RangeKey, number> = {
  "15m": 3 * 60_000,
  "1h": 10 * 60_000,
  "6h": 60 * 60_000,
  "24h": 4 * 60 * 60_000,
  "7d": 24 * 60 * 60_000,
};

/** Tick sejajar menit/jam/tengah malam waktu lokal, bukan angka milidetik acak. */
function timeTicks(from: number, to: number, range: RangeKey): number[] {
  const step = TICK_STEP[range];
  const tz = -new Date().getTimezoneOffset() * 60_000;
  const ticks: number[] = [];
  for (let t = Math.ceil((from + tz) / step) * step - tz; t <= to; t += step) ticks.push(t);
  return ticks;
}

interface Props {
  metric: MetricKey;
  title: string;
  unit: string;
  icon: LucideIcon;
  /** CSS var warna seri, mis. "var(--series-temp)" */
  color: string;
  points: SeriesPoint[];
  stats: RangeStats | null;
  range: RangeKey;
  /** dibulatkan ke 5 dtk oleh pemanggil supaya chart tidak re-render tiap detik */
  now: number;
  limits: [number, number];
  dimmed: boolean;
  loading: boolean;
}

export const MetricChart = memo(function MetricChart({
  metric,
  title,
  unit,
  icon,
  color,
  points,
  stats,
  range,
  now,
  limits,
  dimmed,
  loading,
}: Props) {
  const { durationMs, bucketSec } = RANGES[range];
  const data = useMemo(() => toChartData(points, metric, bucketSec * 1000), [points, metric, bucketSec]);
  const domain = useMemo(() => yDomain(stats, limits, metric), [stats, limits, metric]);
  const from = now - durationMs;
  const ticks = useMemo(() => timeTicks(from, now, range), [from, now, range]);
  const [lo, hi] = limits;
  const mobile = useIsMobile();
  const height = mobile ? HEIGHT_MOBILE : HEIGHT;

  return (
    <Card>
      <CardHeader
        title={`${title} (${unit})`}
        subtitle={
          <>
            <span className="hidden sm:inline">
              Garis: rata-rata per {describeBucket(range)} · Area: rentang min–maks · Ambang {fmt1(lo)}–{fmt1(hi)}{" "}
              {unit}
            </span>
            <span className="sm:hidden">Rata-rata per {describeBucket(range)}</span>
          </>
        }
        icon={icon}
      />

      {/* Legenda ringkas khusus mobile: label garis ambang di dalam chart terlalu sempit di layar kecil. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 px-4 pt-2.5 text-[11px] text-ink-2 sm:hidden" aria-hidden>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full" style={{ background: color }} />
          Rata-rata
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-3.5 rounded-sm opacity-30" style={{ background: color }} />
          Min–maks
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="w-3.5 border-t border-dashed border-critical" />
          Ambang {fmt1(lo)}–{fmt1(hi)}
        </li>
      </ul>

      <div
        className={cn("touch-pan-y px-1 pt-3 transition-opacity sm:px-2", dimmed && "opacity-50")}
        style={{ height: height + 12 }}
      >
        {data.length === 0 ? (
          <EmptyState icon={LineChartIcon} title={loading ? "Memuat data…" : "Belum ada data di rentang ini"}>
            {!loading && "Pastikan collector berjalan dan mengirim ke Supabase."}
          </EmptyState>
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            <ComposedChart data={data} margin={{ top: 8, right: mobile ? 12 : 16, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={[from, now]}
                ticks={ticks}
                allowDataOverflow
                tickFormatter={(t: number) => fmtAxisTime(t, range)}
                stroke="var(--axis)"
                tickLine={false}
                tick={{ fill: "var(--ink-2)", fontSize: 11 }}
                tickMargin={8}
                minTickGap={mobile ? 16 : 24}
              />
              <YAxis
                domain={domain}
                allowDecimals={false}
                width={mobile ? 32 : 36}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--ink-2)", fontSize: 11 }}
                tickCount={5}
              />
              <Tooltip
                isAnimationActive={false}
                cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
                content={({ active, payload }) => {
                  const d = payload?.[0]?.payload as Datum | undefined;
                  if (!active || !d || d.avg == null || !d.band) return null;
                  return <ChartTooltip datum={d} unit={unit} title={title} color={color} range={range} />;
                }}
              />
              <ReferenceLine
                y={hi}
                stroke="var(--critical)"
                strokeDasharray="4 4"
                strokeWidth={1}
                label={
                  mobile
                    ? undefined
                    : {
                        value: `Batas atas ${fmt1(hi)}`,
                        position: "insideTopRight",
                        fill: "var(--ink-2)",
                        fontSize: 11,
                      }
                }
              />
              <ReferenceLine
                y={lo}
                stroke="var(--critical)"
                strokeDasharray="4 4"
                strokeWidth={1}
                label={
                  mobile
                    ? undefined
                    : {
                        value: `Batas bawah ${fmt1(lo)}`,
                        position: "insideBottomRight",
                        fill: "var(--ink-2)",
                        fontSize: 11,
                      }
                }
              />
              <Area
                dataKey="band"
                stroke="none"
                fill={color}
                fillOpacity={0.16}
                isAnimationActive={false}
                activeDot={false}
                connectNulls={false}
              />
              <Line
                dataKey="avg"
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: mobile ? 5 : 4, fill: color, stroke: "var(--surface)", strokeWidth: 2 }}
                isAnimationActive={false}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <dl className="grid grid-cols-4 gap-2 border-t border-line px-4 py-3 sm:gap-3 sm:px-5">
        <Stat label="Minimum" value={fmt1(stats?.min)} unit={unit} />
        <Stat label="Rata-rata" value={fmt1(stats?.avg)} unit={unit} />
        <Stat label="Maksimum" value={fmt1(stats?.max)} unit={unit} />
        <Stat label="Sampel" value={stats ? fmtInt(stats.samples) : "–"} />
      </dl>
    </Card>
  );
});

function ChartTooltip({
  datum,
  unit,
  title,
  color,
  range,
}: {
  datum: Datum;
  unit: string;
  title: string;
  color: string;
  range: RangeKey;
}) {
  const [min, max] = datum.band ?? [0, 0];
  return (
    <div className="min-w-44 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="text-ink-2">{fmtTooltipTime(datum.t, range)}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <span className="h-0.5 w-3 rounded-full" style={{ background: color }} aria-hidden />
        <span className="text-sm font-semibold text-ink tabular-nums">
          {fmt1(datum.avg)} {unit}
        </span>
        <span className="text-ink-2">{title}</span>
      </div>
      <p className="mt-1 text-ink-2 tabular-nums">
        min {fmt1(min)} · maks {fmt1(max)} · {datum.samples} sampel
      </p>
    </div>
  );
}
