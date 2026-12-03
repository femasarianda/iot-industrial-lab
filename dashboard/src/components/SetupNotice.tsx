import { KeyRound } from "lucide-react";
import { Card } from "./ui.tsx";

/** Tampil kalau dashboard/.env belum berisi URL & anon key Supabase. */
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
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-ink">
          <li>
            Buka Supabase → <b>Project Settings → API</b>.
          </li>
          <li>
            Isi <code className="rounded bg-surface-2 px-1 text-xs">VITE_SUPABASE_URL</code> dan{" "}
            <code className="rounded bg-surface-2 px-1 text-xs">VITE_SUPABASE_ANON_KEY</code> (anon / publishable key)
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
          Jangan pakai service_role key di dashboard: key itu hanya untuk collector.
        </p>
      </Card>
    </div>
  );
}
