import { appConfig } from "./config.ts";
import { RANGES, type RangeKey } from "./ranges.ts";
import { db } from "./supabase.ts";
import type { Reading, SeriesPoint } from "./types.ts";

interface SeriesRow {
  bucket: string;
  temperature_avg: number;
  temperature_min: number;
  temperature_max: number;
  humidity_avg: number;
  humidity_min: number;
  humidity_max: number;
  samples: number;
}

export async function fetchSeries(deviceId: string, range: RangeKey, now = Date.now()): Promise<SeriesPoint[]> {
  const { durationMs, bucketSec } = RANGES[range];
  const { data, error } = await db().rpc(appConfig.seriesRpc, {
    p_device_id: deviceId,
    p_from: new Date(now - durationMs).toISOString(),
    // +1 menit: toleransi jam collector yang sedikit lebih cepat dari jam browser
    p_to: new Date(now + 60_000).toISOString(),
    p_bucket_seconds: bucketSec,
  });
  if (error) throw new Error(error.message);
  return (data as SeriesRow[]).map((r) => ({
    t: Date.parse(r.bucket),
    tempAvg: r.temperature_avg,
    tempMin: r.temperature_min,
    tempMax: r.temperature_max,
    humAvg: r.humidity_avg,
    humMin: r.humidity_min,
    humMax: r.humidity_max,
    samples: r.samples,
  }));
}

/** Sama dengan origin date_bin() di SQL, supaya bucket browser & database sejajar. */
const ORIGIN = Date.UTC(2000, 0, 1);

export const bucketStart = (t: number, bucketSec: number) => {
  const size = bucketSec * 1000;
  return ORIGIN + Math.floor((t - ORIGIN) / size) * size;
};

/**
 * Masukkan satu reading realtime ke seri teragregasi tanpa refetch:
 * update rata-rata bucket terakhir secara inkremental, atau buka bucket baru.
 */
export function mergeReading(points: SeriesPoint[], r: Reading, range: RangeKey): SeriesPoint[] {
  const { bucketSec, durationMs } = RANGES[range];
  const t = Date.parse(r.created_at);
  const b = bucketStart(t, bucketSec);
  const last = points.at(-1);

  let next: SeriesPoint[];
  if (last && last.t === b) {
    const n = last.samples + 1;
    next = points.slice(0, -1);
    next.push({
      t: b,
      tempAvg: last.tempAvg + (r.temperature - last.tempAvg) / n,
      tempMin: Math.min(last.tempMin, r.temperature),
      tempMax: Math.max(last.tempMax, r.temperature),
      humAvg: last.humAvg + (r.humidity - last.humAvg) / n,
      humMin: Math.min(last.humMin, r.humidity),
      humMax: Math.max(last.humMax, r.humidity),
      samples: n,
    });
  } else if (!last || b > last.t) {
    next = [
      ...points,
      {
        t: b,
        tempAvg: r.temperature,
        tempMin: r.temperature,
        tempMax: r.temperature,
        humAvg: r.humidity,
        humMin: r.humidity,
        humMax: r.humidity,
        samples: 1,
      },
    ];
  } else {
    // Data lama (mis. antrian collector yang baru terkirim): biarkan refetch berikutnya yang merapikan.
    return points;
  }

  const cutoff = t - durationMs;
  return next.filter((p) => p.t + bucketSec * 1000 > cutoff);
}
