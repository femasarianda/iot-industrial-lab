import { Gauge, Palette, Plug, RotateCcw, Save } from "lucide-react";
import { ThemeSwitcher } from "../components/AppShell.tsx";
import { type FormEvent, useState } from "react";
import { Button, Card, CardHeader } from "../components/ui.tsx";
import { appConfig, supabaseHost } from "../lib/config.ts";
import { type Settings, settingsStore, useSettings } from "../lib/store.ts";

type Draft = Record<keyof Settings, string>;

const toDraft = (s: Settings): Draft => ({
  tempMin: String(s.tempMin),
  tempMax: String(s.tempMax),
  humMin: String(s.humMin),
  humMax: String(s.humMax),
  staleAfterSec: String(s.staleAfterSec),
});

function validate(d: Draft): { values?: Settings; error?: string } {
  const num = (v: string) => Number(v.replace(",", "."));
  const n: Settings = {
    tempMin: num(d.tempMin),
    tempMax: num(d.tempMax),
    humMin: num(d.humMin),
    humMax: num(d.humMax),
    staleAfterSec: num(d.staleAfterSec),
  };
  if (Object.values(n).some((v) => !Number.isFinite(v))) return { error: "Semua kolom harus berisi angka." };
  if (n.tempMin >= n.tempMax) return { error: "Batas bawah suhu harus lebih kecil dari batas atas." };
  if (n.humMin >= n.humMax) return { error: "Batas bawah kelembapan harus lebih kecil dari batas atas." };
  if (n.humMin < 0 || n.humMax > 100) return { error: "Kelembapan harus di antara 0 dan 100 %RH." };
  if (n.staleAfterSec < 5) return { error: "Batas data terlambat minimal 5 detik." };
  return { values: n };
}

export function SettingsPage() {
  const settings = useSettings();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const field = (key: keyof Settings) => ({
    value: draft[key],
    onChange: (e: { target: { value: string } }) => {
      setDraft((d) => ({ ...d, [key]: e.target.value }));
      setMessage(null);
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const { values, error } = validate(draft);
    if (!values) {
      setMessage({ ok: false, text: error ?? "Tidak valid" });
      return;
    }
    settingsStore.set(values);
    setMessage({ ok: true, text: "Tersimpan. Grafik & alarm langsung memakai ambang baru." });
  };

  const reset = () => {
    settingsStore.set(settingsStore.defaults);
    setDraft(toDraft(settingsStore.defaults));
    setMessage({ ok: true, text: "Dikembalikan ke nilai bawaan." });
  };

  return (
    <div className="grid gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <Card>
        <CardHeader
          title="Ambang batas alarm"
          subtitle="Disimpan di browser ini. Nilai di luar ambang ditandai peringatan; lewat 3 °C / 10 %RH dari ambang ditandai kritis."
          icon={Gauge}
        />
        <form onSubmit={onSubmit} className="space-y-6 px-4 pt-4 pb-5 sm:px-5">
          <fieldset className="grid grid-cols-2 gap-3 sm:gap-4">
            <legend className="mb-2 text-sm font-medium text-ink">Suhu (°C)</legend>
            <NumberField label="Batas bawah" step="0.5" {...field("tempMin")} />
            <NumberField label="Batas atas" step="0.5" {...field("tempMax")} />
          </fieldset>
          <fieldset className="grid grid-cols-2 gap-3 sm:gap-4">
            <legend className="mb-2 text-sm font-medium text-ink">Kelembapan relatif (%RH)</legend>
            <NumberField label="Batas bawah" step="1" {...field("humMin")} />
            <NumberField label="Batas atas" step="1" {...field("humMax")} />
          </fieldset>
          <fieldset className="grid grid-cols-2 gap-3 sm:gap-4">
            <legend className="mb-2 text-sm font-medium text-ink">Status perangkat</legend>
            <NumberField
              className="col-span-2 sm:col-span-1"
              label="Dianggap terlambat setelah (detik)"
              step="1"
              hint="Lewat 10× nilai ini, perangkat dianggap offline."
              {...field("staleAfterSec")}
            />
          </fieldset>

          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:flex-wrap sm:items-center">
            {message && (
              <p
                role="status"
                className={`order-first text-sm sm:order-last ${message.ok ? "text-good-ink" : "text-critical-ink"}`}
              >
                {message.text}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 sm:flex">
              <Button type="submit" variant="primary">
                <Save className="size-4" aria-hidden />
                Simpan
              </Button>
              <Button variant="secondary" onClick={reset} className="sm:border-transparent sm:bg-transparent">
                <RotateCcw className="size-4" aria-hidden />
                <span className="sm:hidden">Bawaan</span>
                <span className="hidden sm:inline">Kembalikan bawaan</span>
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <div className="space-y-4 self-start sm:space-y-6">
        <Card>
          <CardHeader title="Tampilan" subtitle="Disimpan di browser ini" icon={Palette} />
          <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-4 sm:px-5">
            <span className="text-sm text-ink-2">Tema</span>
            <ThemeSwitcher />
          </div>
        </Card>

        <Card>
          <CardHeader title="Koneksi" subtitle="Dari dashboard/.env" icon={Plug} />
          <dl className="space-y-3 px-4 pt-4 pb-5 text-sm sm:px-5">
            <Info label="Supabase" value={supabaseHost} />
            <Info label="Tabel" value={appConfig.table} />
            <Info label="Fungsi agregasi" value={`${appConfig.seriesRpc}()`} />
            <Info label="Device ID" value={appConfig.deviceId} />
            <Info label="Interval collector" value={`${appConfig.expectedIntervalSec} detik`} />
          </dl>
          <div className="border-t border-line px-4 py-4 text-xs text-ink-2 sm:px-5">
            Alur data: sensor RS485 → USR-DR134 (Modbus TCP) → collector Node.js → Supabase → dashboard (realtime).
          </div>
        </Card>
      </div>
    </div>
  );
}

function NumberField({
  label,
  hint,
  className,
  ...input
}: {
  className?: string;
  label: string;
  hint?: string;
  value: string;
  step: string;
  onChange: (e: { target: { value: string } }) => void;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="text-xs text-ink-2">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        className="mt-1 block h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 sm:h-9 sm:text-sm"
        {...input}
      />
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-ink-2">{label}</dt>
      <dd className="truncate font-medium text-ink" title={value}>
        {value}
      </dd>
    </div>
  );
}
