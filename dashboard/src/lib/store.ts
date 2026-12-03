import { useSyncExternalStore } from "react";
import type { Thresholds } from "./metrics.ts";

/** Store kecil yang tersimpan di localStorage dan reaktif lintas komponen. */
function createPersistentStore<T extends object>(key: string, defaults: T) {
  const listeners = new Set<() => void>();

  const load = (): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...defaults, ...(JSON.parse(raw) as Partial<T>) } : defaults;
    } catch {
      return defaults;
    }
  };

  let state = load();

  return {
    defaults,
    get: () => state,
    set(patch: Partial<T>) {
      state = { ...state, ...patch };
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        /* mode privat / storage penuh: tetap jalan di memori */
      }
      listeners.forEach((l) => l());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

// ---- Pengaturan ambang & status ----------------------------------------

export interface Settings extends Thresholds {
  /** Data dianggap terlambat jika lebih tua dari ini (detik). */
  staleAfterSec: number;
}

export const settingsStore = createPersistentStore<Settings>("iot.settings", {
  tempMin: 18,
  tempMax: 30,
  humMin: 40,
  humMax: 70,
  staleAfterSec: 30,
});

export function useSettings(): Settings {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get);
}

// ---- Tema --------------------------------------------------------------

export type ThemePref = "system" | "light" | "dark";

export const themeStore = createPersistentStore<{ theme: ThemePref }>("iot.theme", { theme: "system" });

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme() {
  const pref = themeStore.get().theme;
  const dark = pref === "dark" || (pref === "system" && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  // Warna status bar / address bar di HP ikut tema.
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b0b0b" : "#f6f7f8");
}

themeStore.subscribe(applyTheme);
darkQuery.addEventListener("change", applyTheme);
applyTheme();

export function useThemePref(): ThemePref {
  return useSyncExternalStore(themeStore.subscribe, () => themeStore.get().theme);
}
