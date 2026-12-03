import { ChevronLeft, ChevronRight, Database, Download } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  SegmentedControl,
  StatusBadge,
  TONE_ICON,
  TONE_TEXT,
} from "../components/ui.tsx";
import { useTelemetry } from "../hooks/telemetry.tsx";
import { appConfig } from "../lib/config.ts";
import { fmt1, fmtDateTime, fmtInt, fmtShortDate, fmtTimeSec } from "../lib/format.ts";
import { dewPoint, metricStatus, type Thresholds } from "../lib/metrics.ts";
import { RANGE_KEYS, RANGES, type RangeKey } from "../lib/ranges.ts";
import { useSettings } from "../lib/store.ts";
import { db } from "../lib/supabase.ts";
import type { Reading } from "../lib/types.ts";

const PAGE_SIZE = 25;
const EXPORT_CHUNK = 1000;
const EXPORT_LIMIT = 100_000;

export function HistoryPage() {
  const { deviceId, subscribe } = useTelemetry();
  const settings = useSettings();
  const [range, setRange] = useState<RangeKey>("1h");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Reading[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const from = new Date(Date.now() - RANGES[range].durationMs).toISOString();
    const { data, count, error } = await db()
      .from(appConfig.table)
      .select("id, device_id, temperature, humidity, created_at", { count: "exact" })
      .eq("device_id", deviceId)
      .gte("created_at", from)
      .order("created_at", { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setError(null);
    setRows((data ?? []) as Reading[]);
    setTotal(count ?? 0);
  }, [deviceId, range, page]);

  useEffect(() => {
    void load();
  }, [load, tick]);

  // Halaman pertama ikut bergerak saat data baru masuk.
  useEffect(() => subscribe(() => page === 0 && setTick((t) => t + 1)), [subscribe, page]);

  const changeRange = (r: RangeKey) => {
    setRange(r);
    setPage(0);
  };

  const exportCsv = async () => {
    const from = new Date(Date.now() - RANGES[range].durationMs).toISOString();
    const all: Reading[] = [];
    try {
      for (let offset = 0; offset < EXPORT_LIMIT; offset += EXPORT_CHUNK) {
        setExporting(`${fmtInt(all.length)} baris…`);
        const { data, error } = await db()
          .from(appConfig.table)
          .select("id, device_id, temperature, humidity, created_at")
          .eq("device_id", deviceId)
          .gte("created_at", from)
          .order("created_at", { ascending: true })
          .range(offset, offset + EXPORT_CHUNK - 1);
        if (error) throw new Error(error.message);
        all.push(...((data ?? []) as Reading[]));
        if (!data || data.length < EXPORT_CHUNK) break;
      }
      downloadCsv(all, `${deviceId}_${range}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(null);
    }
  };

  const firstRow = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const lastRow = Math.min(total, (page + 1) * PAGE_SIZE);
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Rentang waktu"
          value={range}
          onChange={changeRange}
          fill
          options={RANGE_KEYS.map((k) => ({ value: k, label: RANGES[k].label }))}
        />
        <Button
          variant="primary"
          onClick={exportCsv}
          disabled={exporting !== null || total === 0}
          className="w-full sm:w-auto"
        >
          <Download className="size-4" aria-hidden />
          {exporting ? `Mengekspor ${exporting}` : `Ekspor CSV (${fmtInt(total)} baris)`}
        </Button>
      </div>

      <Card>
        <CardHeader
          title="Data mentah"
          subtitle={`Satu baris = satu pembacaan, ${RANGES[range].label} terakhir, terbaru di atas`}
          icon={Database}
        />
        {error && <p className="px-4 pt-3 text-sm text-critical-ink sm:px-5">Gagal memuat: {error}</p>}

        <div className={`mt-3 overflow-x-auto transition-opacity ${loading && rows.length ? "opacity-60" : ""}`}>
          {rows.length === 0 && !loading ? (
            <EmptyState icon={Database} title="Belum ada data di rentang ini" />
          ) : (
            <>
              {/* Mobile: daftar kartu, tanpa scroll horizontal */}
              <ul className="divide-y divide-line border-t border-line sm:hidden">
                {rows.map((r) => (
                  <MobileRow key={r.id} reading={r} thresholds={settings} />
                ))}
              </ul>
              <table className="hidden w-full min-w-[640px] text-sm sm:table">
                <thead>
                  <tr className="border-y border-line bg-surface-2 text-left text-xs text-ink-2">
                    <th className="px-5 py-2 font-medium">Waktu</th>
                    <th className="px-5 py-2 text-right font-medium">Suhu (°C)</th>
                    <th className="px-5 py-2 text-right font-medium">Kelembapan (%RH)</th>
                    <th className="px-5 py-2 text-right font-medium">Titik embun (°C)</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line tabular-nums">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-surface-2/60">
                      <td className="px-5 py-2 whitespace-nowrap text-ink-2">{fmtDateTime(r.created_at)}</td>
                      <td className="px-5 py-2 text-right text-ink">{fmt1(r.temperature)}</td>
                      <td className="px-5 py-2 text-right text-ink">{fmt1(r.humidity)}</td>
                      <td className="px-5 py-2 text-right text-ink-2">{fmt1(dewPoint(r.temperature, r.humidity))}</td>
                      <td className="px-5 py-2">
                        <RowStatus reading={r} thresholds={settings} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-line px-4 py-2 text-xs text-ink-2 sm:px-5 sm:py-3">
          <span className="tabular-nums">
            {fmtInt(firstRow)}–{fmtInt(lastRow)} dari {fmtInt(total)}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 0}
              className="px-3 sm:h-7 sm:px-2"
            >
              <ChevronLeft className="size-4" aria-hidden />
              Baru
            </Button>
            <Button
              variant="ghost"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= lastPage}
              className="px-3 sm:h-7 sm:px-2"
            >
              Lama
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
        </footer>
      </Card>
    </div>
  );
}

function MobileRow({ reading: r, thresholds }: { reading: Reading; thresholds: Thresholds }) {
  const t = metricStatus("temperature", r.temperature, thresholds);
  const h = metricStatus("humidity", r.humidity, thresholds);
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="w-[4.5rem] shrink-0 tabular-nums">
        <p className="text-sm font-medium text-ink">{fmtTimeSec(r.created_at)}</p>
        <p className="text-xs text-ink-2">{fmtShortDate(r.created_at)}</p>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 tabular-nums">
        <MobileValue value={r.temperature} unit="°C" dot="bg-temp" tone={t.tone} label={t.label} />
        <MobileValue value={r.humidity} unit="%RH" dot="bg-hum" tone={h.tone} label={h.label} />
      </div>
    </li>
  );
}

function MobileValue({
  value,
  unit,
  dot,
  tone,
  label,
}: {
  value: number;
  unit: string;
  dot: string;
  tone: ReturnType<typeof metricStatus>["tone"];
  label: string;
}) {
  const Icon = TONE_ICON[tone];
  return (
    <p className="flex items-center gap-1.5 text-sm text-ink">
      <span className={`size-2 shrink-0 rounded-full ${dot}`} aria-hidden />
      <span className="font-semibold">{fmt1(value)}</span>
      <span className="text-xs text-ink-2">{unit}</span>
      {tone !== "good" && <Icon className={`size-3.5 shrink-0 ${TONE_TEXT[tone]}`} aria-label={label} role="img" />}
    </p>
  );
}

function RowStatus({ reading, thresholds }: { reading: Reading; thresholds: Thresholds }) {
  const t = metricStatus("temperature", reading.temperature, thresholds);
  const h = metricStatus("humidity", reading.humidity, thresholds);
  if (t.tone === "good" && h.tone === "good") return <StatusBadge tone="good" label="Normal" />;
  return (
    <span className="flex flex-wrap gap-1">
      {t.tone !== "good" && <StatusBadge tone={t.tone} label={t.label.replace("Di", "Suhu di")} />}
      {h.tone !== "good" && <StatusBadge tone={h.tone} label={h.label.replace("Di", "RH di")} />}
    </span>
  );
}

function downloadCsv(rows: Reading[], filename: string) {
  const header = "created_at,device_id,temperature_c,humidity_rh,dew_point_c";
  const lines = rows.map((r) =>
    [r.created_at, r.device_id, r.temperature, r.humidity, dewPoint(r.temperature, r.humidity).toFixed(2)].join(","),
  );
  const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
