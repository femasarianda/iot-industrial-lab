import { CircleAlert, Droplets, RefreshCw, Thermometer } from "lucide-react";
import { useMemo, useState } from "react";
import { EventsPanel } from "../components/EventsPanel.tsx";
import { MetricChart } from "../components/MetricChart.tsx";
import { MetricTile } from "../components/MetricTile.tsx";
import { AirQualityCard, DeviceCard } from "../components/StatusCards.tsx";
import { Button, SegmentedControl } from "../components/ui.tsx";
import { useNow } from "../hooks/useNow.ts";
import { useSeries } from "../hooks/useSeries.ts";
import { useTelemetry } from "../hooks/telemetry.tsx";
import { fmtInt } from "../lib/format.ts";
import { findBreaches, metricStatus, rangeStats } from "../lib/metrics.ts";
import { describeBucket, RANGE_KEYS, RANGES, type RangeKey } from "../lib/ranges.ts";
import { useSettings } from "../lib/store.ts";

const RANGE_STORAGE = "iot.range";

function initialRange(): RangeKey {
  const saved = localStorage.getItem(RANGE_STORAGE);
  return saved && saved in RANGES ? (saved as RangeKey) : "1h";
}

export function OverviewPage() {
  const { deviceId, latest, previous, realtime, error } = useTelemetry();
  const settings = useSettings();
  const [range, setRangeState] = useState<RangeKey>(initialRange);
  const series = useSeries(range);
  const now = useNow(1000);
  // Grafik cukup bergeser tiap 5 dtk; mencegah re-render chart setiap detik.
  const chartNow = Math.floor(now / 5000) * 5000;

  const setRange = (r: RangeKey) => {
    setRangeState(r);
    localStorage.setItem(RANGE_STORAGE, r);
  };

  const shownRange = series.range ?? range;
  const rangeLabel = RANGES[range].label;
  const tempStats = useMemo(() => rangeStats(series.points, "temperature"), [series.points]);
  const humStats = useMemo(() => rangeStats(series.points, "humidity"), [series.points]);
  const tempLimits = useMemo<[number, number]>(
    () => [settings.tempMin, settings.tempMax],
    [settings.tempMin, settings.tempMax],
  );
  const humLimits = useMemo<[number, number]>(
    () => [settings.humMin, settings.humMax],
    [settings.humMin, settings.humMax],
  );
  const events = useMemo(
    () => findBreaches(series.points, settings, RANGES[shownRange].bucketSec * 1000),
    [series.points, settings, shownRange],
  );

  const problem = error ?? series.error;
  const dimmed = series.stale || (series.loading && series.points.length > 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Filter: satu baris di atas, mengatur semua yang ada di bawahnya */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <SegmentedControl
          ariaLabel="Rentang waktu"
          value={range}
          onChange={setRange}
          fill
          options={RANGE_KEYS.map((k) => ({ value: k, label: RANGES[k].label }))}
        />
        <div className="flex w-full items-center justify-between gap-3 text-xs text-ink-2 sm:w-auto">
          <span className="tabular-nums">
            Agregasi per {describeBucket(range)}
            {tempStats && ` · ${fmtInt(tempStats.samples)} sampel`}
          </span>
          <Button
            variant="ghost"
            onClick={series.reload}
            title="Muat ulang dari database"
            className="-mr-2 h-9 px-2.5 sm:mr-0 sm:h-7 sm:px-2"
          >
            <RefreshCw className={series.loading ? "size-3.5 animate-spin" : "size-3.5"} aria-hidden />
            <span className="sr-only">Muat ulang</span>
          </Button>
        </div>
      </div>

      {problem && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-critical/30 bg-critical/8 px-4 py-3 text-sm text-ink"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-critical-ink" aria-hidden />
          <div>
            <p className="font-medium">Gagal mengambil data dari Supabase</p>
            <p className="text-ink-2">
              {problem}. Sudah menjalankan{" "}
              <code className="text-xs">supabase/migrations/001_iot_sensor_readings.sql</code>?
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 2xl:grid-cols-4">
        <MetricTile
          label="Suhu"
          icon={Thermometer}
          value={latest?.temperature ?? null}
          unit="°C"
          status={latest ? metricStatus("temperature", latest.temperature, settings) : null}
          stats={tempStats}
          rangeLabel={rangeLabel}
          seriesClass="bg-temp"
        />
        <MetricTile
          label="Kelembapan relatif"
          shortLabel="Kelembapan"
          icon={Droplets}
          value={latest?.humidity ?? null}
          unit="%RH"
          status={latest ? metricStatus("humidity", latest.humidity, settings) : null}
          stats={humStats}
          rangeLabel={rangeLabel}
          seriesClass="bg-hum"
        />
        <AirQualityCard latest={latest} thresholds={settings} className="col-span-2 sm:col-span-1" />
        <DeviceCard
          className="col-span-2 sm:col-span-1"
          deviceId={deviceId}
          latest={latest}
          previous={previous}
          now={now}
          staleAfterSec={settings.staleAfterSec}
          realtime={realtime}
        />
      </div>

      <div className="grid gap-3 sm:gap-4 xl:grid-cols-2">
        <MetricChart
          metric="temperature"
          title="Suhu"
          unit="°C"
          icon={Thermometer}
          color="var(--series-temp)"
          points={series.points}
          stats={tempStats}
          range={shownRange}
          now={chartNow}
          limits={tempLimits}
          dimmed={dimmed}
          loading={series.loading}
        />
        <MetricChart
          metric="humidity"
          title="Kelembapan"
          unit="%RH"
          icon={Droplets}
          color="var(--series-hum)"
          points={series.points}
          stats={humStats}
          range={shownRange}
          now={chartNow}
          limits={humLimits}
          dimmed={dimmed}
          loading={series.loading}
        />
      </div>

      <EventsPanel
        latest={latest}
        events={events}
        thresholds={settings}
        range={shownRange}
        rangeLabel={RANGES[shownRange].label}
      />
    </div>
  );
}
