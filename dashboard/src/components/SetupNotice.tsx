import { KeyRound } from "lucide-react";
import { hasSecretKeyInBrowser } from "../lib/config.ts";
import { Card } from "./ui.tsx";

/** Tampil kalau dashboard/.env belum berisi URL & publishable key Supabase (atau malah berisi secret key). */
export function SetupNotice() {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <Card className="w-full max-w-lg p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-accent/10 text-accent-ink">
            <KeyRound className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-base font-semibold text-ink">Hubungkan ke Supabase</h1>
            <p className="text-sm text-ink-2">Dashboard belum tahu harus membaca data dari mana.</p>
          </div>
        </div>
        {hasSecretKeyInBrowser && (
          <p role="alert" className="mt-5 rounded-lg bg-critical/10 px-3 py-2 text-sm text-critical-ink">
            <b>dashboard/.env berisi SECRET key (sb_secret_…).</b> Hapus dari sini dan ganti dengan publishable key.
            Secret key hanya untuk collector. Kalau file ini sempat dibagikan, buat secret key baru di Supabase.
          </p>
        )}
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-ink">
          <li>
            Buka Supabase → <b>Project Settings → API Keys</b>.
          </li>
          <li>
            Isi <code className="rounded bg-surface-2 px-1 text-xs">VITE_SUPABASE_URL</code> dan{" "}
            <code className="rounded bg-surface-2 px-1 text-xs">VITE_SUPABASE_PUBLISHABLE_KEY</code> (
            <code className="rounded bg-surface-2 px-1 text-xs">sb_publishable_…</code>)
            di <code className="rounded bg-surface-2 px-1 text-xs">dashboard/.env</code>.
          </li>
          <li>
            Jalankan{" "}
            <code className="rounded bg-surface-2 px-1 text-xs">supabase/migrations/001_iot_sensor_readings.sql</code>{" "}
            di SQL Editor.
          </li>
          <li>
            Restart <code className="rounded bg-surface-2 px-1 text-xs">npm run dashboard</code>.
          </li>
        </ol>
        <p className="mt-5 text-xs text-ink-2">
          Jangan pakai secret key (sb_secret_…) di dashboard: key itu hanya untuk collector.
        </p>
      </Card>
    </div>
  );
}
