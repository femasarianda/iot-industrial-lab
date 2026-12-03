import { BellRing, PartyPopper } from "lucide-react";
import { fmt1, fmtDuration, fmtTooltipTime } from "../lib/format.ts";
import { type BreachEvent, limitsOf, metricStatus, type Thresholds } from "../lib/metrics.ts";
import type { RangeKey } from "../lib/ranges.ts";
import type { MetricKey, Reading, Tone } from "../lib/types.ts";
import { Card, CardHeader, EmptyState, StatusBadge, TONE_ICON, TONE_TEXT } from "./ui.tsx";

const NAME: Record<MetricKey, string> = { temperature: "Suhu", humidity: "Kelembapan" };
const UNIT: Record<MetricKey, string> = { temperature: "°C", humidity: "%RH" };
const MAX_EVENTS = 8;

export function EventsPanel({
  latest,
  events,
  thresholds,
  range,
  rangeLabel,
}: {
  latest: Reading | null;
  events: BreachEvent[];
  thresholds: Thresholds;
  range: RangeKey;
  rangeLabel: string;
}) {
  const active = latest
    ? (["temperature", "humidity"] as const)
        .map((m) => ({ metric: m, value: latest[m], status: metricStatus(m, latest[m], thresholds) }))
        .filter((a) => a.status.tone !== "good")
    : [];

  return (
    <Card>
      <CardHeader
        title="Alarm & kejadian"
        subtitle={`Pembacaan di luar ambang, ${rangeLabel} terakhir`}
        icon={BellRing}
        actions={
          <StatusBadge
            tone={active.length ? worstTone(active.map((a) => a.status.tone)) : "good"}
            label={active.length ? `${active.length} alarm aktif` : "Tidak ada alarm"}
          />
        }
      />

      <div className="px-4 pt-3 pb-4 sm:px-5">
        {active.length > 0 && (
          <ul className="mb-4 space-y-2">
            {active.map((a) => {
              const [lo, hi] = limitsOf(a.metric, thresholds);
              const Icon = TONE_ICON[a.status.tone];
              return (
                <li key={a.metric} className="flex items-start gap-3 rounded-lg bg-surface-2 px-3 py-2.5 text-sm">
                  <Icon className={`mt-0.5 size-4 shrink-0 ${TONE_TEXT[a.status.tone]}`} aria-hidden />
                  <div>
                    <p className="font-medium text-ink">
                      {NAME[a.metric]} {fmt1(a.value)} {UNIT[a.metric]}: {a.status.label.toLowerCase()}
                    </p>
                    <p className="text-xs text-ink-2">
                      Ambang {fmt1(lo)}–{fmt1(hi)} {UNIT[a.metric]} · ubah di Pengaturan
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {events.length === 0 ? (
          <EmptyState icon={PartyPopper} title="Tidak ada kejadian">
            Rata-rata suhu & kelembapan selalu dalam ambang selama {rangeLabel} terakhir.
          </EmptyState>
        ) : (
          <ol className="divide-y divide-line">
            {events.slice(0, MAX_EVENTS).map((e) => (
              <EventRow key={`${e.metric}-${e.start}`} event={e} range={range} />
            ))}
          </ol>
        )}
        {events.length > MAX_EVENTS && (
          <p className="pt-2 text-xs text-ink-2">+{events.length - MAX_EVENTS} kejadian lain lebih lama</p>
        )}
      </div>
    </Card>
  );
}

function EventRow({ event: e, range }: { event: BreachEvent; range: RangeKey }) {
  const tone: Tone = "warning";
  const Icon = TONE_ICON[tone];
  return (
    <li className="flex items-start gap-3 py-2.5 text-sm">
      <Icon className={`mt-0.5 size-4 shrink-0 ${TONE_TEXT[tone]}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">
          {NAME[e.metric]} {e.kind === "high" ? "di atas" : "di bawah"} batas
          <span className="block font-normal text-ink-2 sm:inline">
            <span className="hidden sm:inline"> · </span>
            {e.kind === "high" ? "puncak" : "terendah"} {fmt1(e.peak)} {UNIT[e.metric]}
          </span>
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-2 tabular-nums">
          <span>
            {fmtTooltipTime(e.start, range)} – {e.ongoing ? "sekarang" : fmtTooltipTime(e.end, range)} ·{" "}
            {fmtDuration(e.end - e.start)}
          </span>
          {e.ongoing && <StatusBadge tone="warning" label="Berlangsung" className="sm:hidden" />}
        </p>
      </div>
      {e.ongoing && (
        <span className="hidden shrink-0 sm:block">
          <StatusBadge tone="warning" label="Berlangsung" />
        </span>
      )}
    </li>
  );
}

function worstTone(tones: Tone[]): Tone {
  return tones.includes("critical") ? "critical" : tones.includes("warning") ? "warning" : "good";
}
