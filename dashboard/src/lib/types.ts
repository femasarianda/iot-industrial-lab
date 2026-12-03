/** Satu baris tabel iot_sensor_readings. */
export interface Reading {
  id: number;
  device_id: string;
  temperature: number;
  humidity: number;
  created_at: string;
}

/** Satu bucket waktu hasil agregasi (avg/min/max) untuk grafik. */
export interface SeriesPoint {
  /** awal bucket, epoch ms */
  t: number;
  tempAvg: number;
  tempMin: number;
  tempMax: number;
  humAvg: number;
  humMin: number;
  humMax: number;
  samples: number;
}

export type MetricKey = "temperature" | "humidity";

export type Tone = "good" | "warning" | "critical" | "neutral";
