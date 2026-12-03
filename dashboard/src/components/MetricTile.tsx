import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { fmt1, fmtDelta } from "../lib/format.ts";
import type { RangeStats, Status } from "../lib/metrics.ts";
import { Card, cn, StatusBadge } from "./ui.tsx";

/**
 * Tile angka utama. Angka & teks memakai warna ink; warna seri hanya pada
 * aksen (garis atas + ikon) sebagai penanda identitas.
 */
export function MetricTile({
  label,
  icon: Icon,
  value,
  unit,
  status,
  stats,
  rangeLabel,
  seriesClass,
}: {
  label: string;
  icon: LucideIcon;
  value: number | null;
  unit: string;
  status: Status | null;
  stats: RangeStats | null;
  rangeLabel: string;
  /** kelas warna seri, mis. "bg-temp" */
  seriesClass: string;
}) {
  const delta = stats ? stats.last - stats.first : null;
  const TrendIcon = delta == null || Math.abs(delta) < 0.05 ? Minus : delta > 0 ? TrendingUp : TrendingDown;

  return (
    <Card className="relative overflow-hidden">
      <span className={cn("absolute inset-x-0 top-0 h-0.5", seriesClass)} aria-hidden />
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <div className="flex items-center gap-2">
          <span className={cn("grid size-7 place-items-center rounded-md text-white", seriesClass)}>
            <Icon className="size-4" aria-hidden />
          </span>
          <span className="text-sm font-medium text-ink-2">{label}</span>
        </div>
        {status && <StatusBadge tone={status.tone} label={status.label} />}
      </div>

      <p className="px-5 pt-3 text-ink">
        <span className="text-4xl font-semibold tracking-tight">{fmt1(value)}</span>
        <span className="ml-1 text-lg text-ink-2">{unit}</span>
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-5 py-3 text-xs text-ink-2">
        <span className="inline-flex items-center gap-1">
          <TrendIcon className="size-3.5" aria-hidden />
          {delta == null ? "Belum ada tren" : `${fmtDelta(delta)} ${unit} dalam ${rangeLabel}`}
        </span>
        {stats && (
          <span className="tabular-nums">
            Min {fmt1(stats.min)} · Maks {fmt1(stats.max)}
          </span>
        )}
      </div>
    </Card>
  );
}
