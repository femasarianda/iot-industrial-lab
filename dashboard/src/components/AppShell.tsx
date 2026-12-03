import { Activity, History, LayoutDashboard, type LucideIcon, Monitor, Moon, Settings, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { supabaseHost } from "../lib/config.ts";
import { type ThemePref, themeStore, useThemePref } from "../lib/store.ts";
import { hrefFor, type Route } from "../hooks/useHashRoute.ts";
import { type RealtimeState, useTelemetry } from "../hooks/telemetry.tsx";
import { cn, SegmentedControl } from "./ui.tsx";

const NAV: { route: Route; label: string; icon: LucideIcon }[] = [
  { route: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { route: "history", label: "Riwayat data", icon: History },
  { route: "settings", label: "Pengaturan", icon: Settings },
];

const TITLES: Record<Route, { title: string; subtitle: string }> = {
  overview: { title: "Ringkasan", subtitle: "Kondisi ruangan saat ini dan tren terbaru" },
  history: { title: "Riwayat data", subtitle: "Data mentah per pembacaan, bisa diekspor ke CSV" },
  settings: { title: "Pengaturan", subtitle: "Ambang batas alarm, tampilan, dan info koneksi" },
};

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
            <NavLink key={item.route} item={item} active={route === item.route} />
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

      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-page/85 backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:hidden">
          <Brand compact />
          <ThemeSwitcher />
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden" aria-label="Navigasi utama">
          {NAV.map((item) => (
            <NavLink key={item.route} item={item} active={route === item.route} />
          ))}
        </nav>
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
            <p className="text-sm text-ink-2">{subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <RealtimePill />
            <div className="hidden lg:block">
              <ThemeSwitcher />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a href={hrefFor("overview")} className={cn("flex items-center gap-2.5", !compact && "px-5 pt-5 pb-1")}>
      <span className="grid size-8 place-items-center rounded-lg bg-accent text-white">
        <Activity className="size-4.5" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-ink">IoT Industrial Lab</span>
        <span className="block text-xs text-ink-2">Environmental monitoring</span>
      </span>
    </a>
  );
}

function NavLink({ item, active }: { item: (typeof NAV)[number]; active: boolean }) {
  const Icon = item.icon;
  return (
    <a
      href={hrefFor(item.route)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
        active ? "bg-accent/10 text-accent-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
      )}
    >
      <Icon className="size-4" aria-hidden />
      {item.label}
    </a>
  );
}

const REALTIME_LABEL: Record<RealtimeState, string> = {
  connecting: "Menghubungkan…",
  live: "Realtime aktif",
  error: "Realtime gagal",
  closed: "Realtime terputus",
};

function RealtimePill() {
  const { realtime } = useTelemetry();
  const live = realtime === "live";
  const bad = realtime === "error" || realtime === "closed";
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink"
      role="status"
    >
      <span className="relative flex size-2">
        {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}
        <span className={cn("relative inline-flex size-2 rounded-full", live ? "bg-good" : bad ? "bg-critical" : "bg-ink-3")} />
      </span>
      {REALTIME_LABEL[realtime]}
    </span>
  );
}

function ThemeSwitcher() {
  const pref = useThemePref();
  return (
    <SegmentedControl<ThemePref>
      ariaLabel="Tema tampilan"
      value={pref}
      onChange={(theme) => themeStore.set({ theme })}
      options={[
        { value: "light", label: <Sun className="size-3.5" aria-label="Terang" />, title: "Terang" },
        { value: "system", label: <Monitor className="size-3.5" aria-label="Ikuti sistem" />, title: "Ikuti sistem" },
        { value: "dark", label: <Moon className="size-3.5" aria-label="Gelap" />, title: "Gelap" },
      ]}
      className="[&_button]:px-2.5"
    />
  );
}
