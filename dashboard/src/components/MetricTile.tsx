import { Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { fmt1, fmtDelta } from "../lib/format.ts";
import type { RangeStats, Status } from "../lib/metrics.ts";
import { Card, cn, StatusBadge } from "./ui.tsx";

/**
 * Tile angka utama. Angka & teks memakai warna ink; warna seri hanya pada
 * aksen (garis atas + ikon) sebagai penanda identitas.
 *
 * Mobile: dua tile berdampingan, jadi isinya disusun vertikal
 * (label → angka → status → tren) agar muat di ~170px.
 */
export function MetricTile({
  label,
  shortLabel,
  icon: Icon,
  value,
  unit,
  status,
  stats,
  rangeLabel,
  seriesClass,
}: {
  label: string;
  /** label untuk layar sempit, mis. "Kelembapan" */
  shortLabel?: string;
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
    <Card className="relative flex flex-col overflow-hidden">
      <span className={cn("absolute inset-x-0 top-0 h-0.5", seriesClass)} aria-hidden />
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn("grid size-7 shrink-0 place-items-center rounded-md text-white", seriesClass)}>
            <Icon className="size-4" aria-hidden />
          </span>
          <span className="truncate text-sm font-medium text-ink-2">
            {shortLabel ? (
              <>
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </>
            ) : (
              label
            )}
          </span>
        </div>
        {status && (
          <span className="hidden shrink-0 sm:block">
            <StatusBadge tone={status.tone} label={status.label} />
          </span>
        )}
      </div>

      <p className="px-4 pt-3 text-ink sm:px-5">
        <span className="text-[2.5rem] leading-none font-semibold tracking-tight tabular-nums sm:text-4xl">
          {fmt1(value)}
        </span>
        <span className="ml-1 text-base text-ink-2 sm:text-lg">{unit}</span>
      </p>

      {status && (
        <div className="px-4 pt-2.5 sm:hidden">
          <StatusBadge tone={status.tone} label={status.label} />
        </div>
      )}

      <div className="mt-auto pt-3">
        <div className="flex flex-col gap-1 border-t border-line px-4 py-2.5 text-xs text-ink-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:px-5 sm:py-3">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <TrendIcon className="size-3.5 shrink-0" aria-hidden />
            {delta == null ? (
              "Belum ada tren"
            ) : (
              <>
                {fmtDelta(delta)}
                <span className="sm:hidden">/{rangeLabel}</span>
                <span className="hidden sm:inline">
                  {" "}
                  {unit} dalam {rangeLabel}
                </span>
              </>
            )}
          </span>
          {stats && (
            <span className="tabular-nums" title="Minimum–maksimum dalam rentang">
              Rentang {fmt1(stats.min)}–{fmt1(stats.max)}
              <span className="hidden sm:inline"> {unit}</span>
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
