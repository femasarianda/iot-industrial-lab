import { CloudFog, Cpu } from "lucide-react";
import { appConfig } from "../lib/config.ts";
import { fmt1, fmtAgo, fmtTimeSec } from "../lib/format.ts";
import { absoluteHumidity, comfort, dewPoint, type Status, type Thresholds } from "../lib/metrics.ts";
import type { Reading } from "../lib/types.ts";
import type { RealtimeState } from "../hooks/telemetry.tsx";
import { Card, CardHeader, StatusBadge } from "./ui.tsx";

export function deviceStatus(latest: Reading | null, now: number, staleAfterSec: number): Status {
  if (!latest) return { tone: "neutral", label: "Belum ada data" };
  const age = (now - Date.parse(latest.created_at)) / 1000;
  if (age <= staleAfterSec) return { tone: "good", label: "Online" };
  if (age <= staleAfterSec * 10) return { tone: "warning", label: "Terlambat" };
  return { tone: "critical", label: "Offline" };
}

const REALTIME_TEXT: Record<RealtimeState, string> = {
  connecting: "Menghubungkan",
  live: "Terhubung",
  error: "Gagal",
  closed: "Terputus",
};

export function DeviceCard({
  deviceId,
  latest,
  previous,
  now,
  staleAfterSec,
  realtime,
  className,
}: {
  className?: string;
  deviceId: string;
  latest: Reading | null;
  previous: Reading | null;
  now: number;
  staleAfterSec: number;
  realtime: RealtimeState;
}) {
  const status = deviceStatus(latest, now, staleAfterSec);
  const interval = latest && previous ? (Date.parse(latest.created_at) - Date.parse(previous.created_at)) / 1000 : null;

  return (
    <Card className={className}>
      <CardHeader title="Perangkat" icon={Cpu} actions={<StatusBadge tone={status.tone} label={status.label} />} />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 pt-3 pb-4 sm:px-5 text-sm">
        <Row label="Device ID" value={deviceId} />
        <Row
          label="Data terakhir"
          value={latest ? fmtAgo(now - Date.parse(latest.created_at)) : "–"}
          title={latest ? fmtTimeSec(latest.created_at) : undefined}
        />
        <Row
          label="Interval data"
          value={interval != null && interval < 3600 ? `${fmt1(interval)} dtk` : "–"}
          hint={`target ${appConfig.expectedIntervalSec} dtk`}
        />
        <Row label="Realtime" value={REALTIME_TEXT[realtime]} />
      </dl>
    </Card>
  );
}

export function AirQualityCard({
  latest,
  thresholds,
  className,
}: {
  latest: Reading | null;
  thresholds: Thresholds;
  className?: string;
}) {
  const t = latest?.temperature ?? null;
  const rh = latest?.humidity ?? null;
  const dp = t != null && rh != null ? dewPoint(t, rh) : null;
  const ah = t != null && rh != null ? absoluteHumidity(t, rh) : null;
  const spread = t != null && dp != null ? t - dp : null;
  const state = t != null && rh != null ? comfort(t, rh, thresholds) : null;
  // Selisih < 3 °C: permukaan yang sedikit lebih dingin (pipa AC, panel) mulai rawan embun.
  const condensation = spread != null && spread < 3;

  return (
    <Card className={className}>
      <CardHeader
        title="Kondisi udara"
        subtitle="Dihitung dari suhu & kelembapan"
        icon={CloudFog}
        actions={state && <StatusBadge tone={state.tone} label={state.label} />}
      />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 pt-3 pb-4 sm:px-5 text-sm">
        <Row label="Titik embun" value={dp != null ? `${fmt1(dp)} °C` : "–"} />
        <Row label="Kelembapan absolut" value={ah != null ? `${fmt1(ah)} g/m³` : "–"} />
        <Row label="Selisih suhu–embun" value={spread != null ? `${fmt1(spread)} °C` : "–"} />
        <div className="min-w-0">
          <dt className="text-xs text-ink-2">Risiko kondensasi</dt>
          <dd className="mt-1">
            {spread == null ? (
              <span className="text-ink-2">–</span>
            ) : (
              <StatusBadge tone={condensation ? "warning" : "good"} label={condensation ? "Waspada" : "Rendah"} />
            )}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function Row({ label, value, hint, title }: { label: string; value: string; hint?: string; title?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-ink-2">{label}</dt>
      <dd className="mt-0.5 truncate font-medium text-ink tabular-nums" title={title}>
        {value}
        {hint && <span className="ml-1 text-xs font-normal text-ink-3">({hint})</span>}
      </dd>
    </div>
  );
}
