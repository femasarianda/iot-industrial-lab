import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { appConfig } from "../lib/config.ts";
import { db } from "../lib/supabase.ts";
import type { Reading } from "../lib/types.ts";

export type RealtimeState = "connecting" | "live" | "error" | "closed";

interface TelemetryValue {
  deviceId: string;
  latest: Reading | null;
  previous: Reading | null;
  loading: boolean;
  error: string | null;
  realtime: RealtimeState;
  /** Daftarkan listener untuk setiap reading baru; return fungsi unsubscribe. */
  subscribe: (fn: (r: Reading) => void) => () => void;
}

const TelemetryContext = createContext<TelemetryValue | null>(null);

/**
 * Satu-satunya koneksi realtime ke Supabase untuk seluruh aplikasi.
 * Komponen lain berlangganan lewat `subscribe` alih-alih membuka channel sendiri.
 */
export function TelemetryProvider({ deviceId, children }: { deviceId: string; children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<{
    latest: Reading | null;
    previous: Reading | null;
    loading: boolean;
    error: string | null;
  }>({ latest: null, previous: null, loading: true, error: null });
  const [realtime, setRealtime] = useState<RealtimeState>("connecting");
  const listeners = useRef(new Set<(r: Reading) => void>());

  useEffect(() => {
    let cancelled = false;
    const client = db();

    client
      .from(appConfig.table)
      .select("*")
      .eq("device_id", deviceId)
      .order("created_at", { ascending: false })
      .limit(2)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setSnapshot((s) => ({ ...s, loading: false, error: error.message }));
          return;
        }
        const rows = (data ?? []) as Reading[];
        setSnapshot((s) =>
          // realtime mungkin sudah lebih dulu membawa data yang lebih baru
          s.latest && rows[0] && Date.parse(s.latest.created_at) > Date.parse(rows[0].created_at)
            ? { ...s, loading: false }
            : { latest: rows[0] ?? null, previous: rows[1] ?? null, loading: false, error: null },
        );
      });

    const channel = client
      .channel(`iot-readings:${deviceId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: appConfig.table, filter: `device_id=eq.${deviceId}` },
        (payload) => {
          const r = payload.new as Reading;
          setSnapshot((s) =>
            s.latest && Date.parse(s.latest.created_at) >= Date.parse(r.created_at)
              ? s
              : { latest: r, previous: s.latest, loading: false, error: null },
          );
          listeners.current.forEach((fn) => fn(r));
        },
      )
      .subscribe((status) => {
        if (cancelled) return;
        if (status === "SUBSCRIBED") setRealtime("live");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setRealtime("error");
        else if (status === "CLOSED") setRealtime("closed");
      });

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [deviceId]);

  const subscribe = useCallback((fn: (r: Reading) => void) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  const value = useMemo<TelemetryValue>(
    () => ({ deviceId, ...snapshot, realtime, subscribe }),
    [deviceId, snapshot, realtime, subscribe],
  );

  return <TelemetryContext.Provider value={value}>{children}</TelemetryContext.Provider>;
}

export function useTelemetry(): TelemetryValue {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error("useTelemetry harus dipakai di dalam <TelemetryProvider>");
  return ctx;
}
