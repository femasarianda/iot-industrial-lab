interface RangeDef {
  label: string;
  durationMs: number;
  /** Lebar bucket agregasi. Dipilih agar tiap rentang <= ~360 titik (batas PostgREST 1000). */
  bucketSec: number;
}

const MIN = 60_000;

export const RANGES = {
  "15m": { label: "15 mnt", durationMs: 15 * MIN, bucketSec: 5 },
  "1h": { label: "1 jam", durationMs: 60 * MIN, bucketSec: 15 },
  "6h": { label: "6 jam", durationMs: 6 * 60 * MIN, bucketSec: 60 },
  "24h": { label: "24 jam", durationMs: 24 * 60 * MIN, bucketSec: 300 },
  "7d": { label: "7 hari", durationMs: 7 * 24 * 60 * MIN, bucketSec: 1800 },
} as const satisfies Record<string, RangeDef>;

export type RangeKey = keyof typeof RANGES;

export const RANGE_KEYS = Object.keys(RANGES) as RangeKey[];

export function describeBucket(range: RangeKey): string {
  const s = RANGES[range].bucketSec;
  return s < 60 ? `${s} dtk` : s < 3600 ? `${s / 60} mnt` : `${s / 3600} jam`;
}
