import { useCallback, useEffect, useState } from "react";
import type { RangeKey } from "../lib/ranges.ts";
import { fetchSeries, mergeReading } from "../lib/series.ts";
import type { SeriesPoint } from "../lib/types.ts";
import { useTelemetry } from "./telemetry.tsx";

interface SeriesState {
  points: SeriesPoint[];
  /** rentang milik `points`; berbeda dari yang diminta saat sedang memuat */
  range: RangeKey | null;
  loading: boolean;
  error: string | null;
}

/**
 * Seri teragregasi untuk grafik. Fetch sekali per rentang, lalu diperbarui
 * inkremental dari realtime. Saat ganti rentang, data lama tetap tampil
 * (redup) sampai data baru datang: tanpa skeleton, tanpa layout lompat.
 */
export function useSeries(range: RangeKey) {
  const { deviceId, subscribe } = useTelemetry();
  const [state, setState] = useState<SeriesState>({ points: [], range: null, loading: true, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchSeries(deviceId, range)
      .then((points) => {
        if (!cancelled) setState({ points, range, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: err instanceof Error ? err.message : String(err) }));
      });
    return () => {
      cancelled = true;
    };
  }, [deviceId, range, reloadKey]);

  useEffect(
    () =>
      subscribe((r) =>
        setState((s) => (s.range === range ? { ...s, points: mergeReading(s.points, r, range) } : s)),
      ),
    [subscribe, range],
  );

  // Sinkron ulang saat tab kembali aktif (browser menahan timer di tab tersembunyi).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setReloadKey((k) => k + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { ...state, stale: state.range !== range, reload };
}
