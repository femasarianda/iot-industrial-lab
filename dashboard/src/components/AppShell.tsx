import { Activity, History, LayoutDashboard, type LucideIcon, Monitor, Moon, Settings, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { supabaseHost } from "../lib/config.ts";
import { type ThemePref, themeStore, useThemePref } from "../lib/store.ts";
import { hrefFor, type Route } from "../hooks/useHashRoute.ts";
import { type RealtimeState, useTelemetry } from "../hooks/telemetry.tsx";
import { cn, SegmentedControl } from "./ui.tsx";

const NAV: { route: Route; label: string; short: string; icon: LucideIcon }[] = [
  { route: "overview", label: "Ringkasan", short: "Ringkasan", icon: LayoutDashboard },
  { route: "history", label: "Riwayat data", short: "Riwayat", icon: History },
  { route: "settings", label: "Pengaturan", short: "Pengaturan", icon: Settings },
];

const TITLES: Record<Route, { title: string; subtitle: string }> = {
  overview: { title: "Ringkasan", subtitle: "Kondisi ruangan saat ini dan tren terbaru" },
  history: { title: "Riwayat data", subtitle: "Data mentah per pembacaan, bisa diekspor ke CSV" },
  settings: { title: "Pengaturan", subtitle: "Ambang batas alarm, tampilan, dan info koneksi" },
};

/**
 * Layout:
 * - Desktop (lg+): sidebar kiri + header judul.
 * - Mobile/tablet: header ringkas (judul + status realtime + tema) dan
 *   tab bar di bawah, supaya navigasi terjangkau jempol.
 */
export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const { deviceId } = useTelemetry();
  const { title, subtitle } = TITLES[route];

  return (
    <div className="min-h-dvh lg:pl-60">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-surface lg:flex">
        <Brand />
        <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Navigasi utama">
          {NAV.map((item) => (
            <SideLink key={item.route} item={item} active={route === item.route} />
          ))}
        </nav>
        <div className="border-t border-line px-5 py-4 text-xs text-ink-2">
          <p className="font-medium text-ink">{deviceId}</p>
          <p className="mt-0.5">Sensor T/H RS485 · USR-DR134</p>
          <p className="mt-0.5 truncate" title={supabaseHost}>
            {supabaseHost}
          </p>
        </div>
      </aside>

      {/* Header mobile */}
      <header className="sticky top-0 z-30 border-b border-line bg-page/85 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
          <a href={hrefFor("overview")} aria-label="IoT Industrial Lab, ke Ringkasan">
            <BrandMark />
          </a>
          <div className="min-w-0 flex-1 leading-tight">
            <h1 className="truncate text-base font-semibold tracking-tight text-ink">{title}</h1>
            <p className="truncate text-xs text-ink-2">{deviceId} · IoT Industrial Lab</p>
          </div>
          <RealtimePill compact />
          <ThemeToggle />
        </div>
      </header>

      {/* Header desktop */}
      <header className="sticky top-0 z-20 hidden border-b border-line bg-page/85 backdrop-blur lg:block">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-8 py-4">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-ink-2">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <RealtimePill />
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 lg:px-8 lg:pb-8">
        {children}
      </main>

      {/* Tab bar mobile */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-3">
          {NAV.map((item) => (
            <li key={item.route}>
              <TabLink item={item} active={route === item.route} />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function BrandMark() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-white shadow-sm">
      <Activity className="size-4.5" aria-hidden />
    </span>
  );
}

function Brand() {
  return (
    <a href={hrefFor("overview")} className="flex items-center gap-2.5 px-5 pt-5 pb-1">
      <BrandMark />
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-ink">IoT Industrial Lab</span>
        <span className="block text-xs text-ink-2">Environmental monitoring</span>
      </span>
    </a>
  );
}

function SideLink({ item, active }: { item: (typeof NAV)[number]; active: boolean }) {
  const Icon = item.icon;
  return (
    <a
      href={hrefFor(item.route)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active ? "bg-accent/10 text-accent-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
      )}
    >
      <Icon className="size-4" aria-hidden />
      {item.label}
    </a>
  );
}

function TabLink({ item, active }: { item: (typeof NAV)[number]; active: boolean }) {
  const Icon = item.icon;
  return (
    <a
      href={hrefFor(item.route)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors select-none",
        active ? "text-accent-ink" : "text-ink-2 active:text-ink",
      )}
    >
      <span
        className={cn(
          "grid h-7 w-14 place-items-center rounded-full transition-colors",
          active ? "bg-accent/12" : "bg-transparent",
        )}
      >
        <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
      </span>
      {item.short}
    </a>
  );
}

const REALTIME_LABEL: Record<RealtimeState, string> = {
  connecting: "Menghubungkan…",
  live: "Realtime aktif",
  error: "Realtime gagal",
  closed: "Realtime terputus",
};

const REALTIME_SHORT: Record<RealtimeState, string> = {
  connecting: "…",
  live: "Live",
  error: "Gagal",
  closed: "Putus",
};

function RealtimePill({ compact = false }: { compact?: boolean }) {
  const { realtime } = useTelemetry();
  const live = realtime === "live";
  const bad = realtime === "error" || realtime === "closed";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface text-xs font-medium text-ink",
        compact ? "h-8 px-2.5" : "gap-2 px-3 py-1",
      )}
      role="status"
      title={REALTIME_LABEL[realtime]}
    >
      <span className="relative flex size-2">
        {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}
        <span
          className={cn(
            "relative inline-flex size-2 rounded-full",
            live ? "bg-good" : bad ? "bg-critical" : "bg-ink-3",
          )}
        />
      </span>
      {compact ? (
        <>
          <span aria-hidden>{REALTIME_SHORT[realtime]}</span>
          <span className="sr-only">{REALTIME_LABEL[realtime]}</span>
        </>
      ) : (
        REALTIME_LABEL[realtime]
      )}
    </span>
  );
}

const THEME_OPTIONS: { value: ThemePref; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Terang", icon: Sun },
  { value: "system", label: "Ikuti sistem", icon: Monitor },
  { value: "dark", label: "Gelap", icon: Moon },
];

export function ThemeSwitcher({ className }: { className?: string }) {
  const pref = useThemePref();
  return (
    <SegmentedControl<ThemePref>
      ariaLabel="Tema tampilan"
      value={pref}
      onChange={(theme) => themeStore.set({ theme })}
      options={THEME_OPTIONS.map(({ value, label, icon: Icon }) => ({
        value,
        title: label,
        label: <Icon className="size-3.5" aria-label={label} />,
      }))}
      className={cn("[&_button]:px-2.5", className)}
    />
  );
}

/** Mobile: satu tombol yang berputar Terang → Gelap → Sistem (pilihan lengkap ada di Pengaturan). */
function ThemeToggle() {
  const pref = useThemePref();
  const order: ThemePref[] = ["light", "dark", "system"];
  const next = order[(order.indexOf(pref) + 1) % order.length];
  const current = THEME_OPTIONS.find((o) => o.value === pref) ?? THEME_OPTIONS[1];
  const Icon = current.icon;
  return (
    <button
      type="button"
      onClick={() => themeStore.set({ theme: next })}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors active:bg-surface-2"
      aria-label={`Tema: ${current.label}. Ketuk untuk ganti.`}
      title={`Tema: ${current.label}`}
    >
      <Icon className="size-4" aria-hidden />
    </button>
  );
}
