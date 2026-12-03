/** Satu hasil baca sensor, sudah dalam satuan fisik. */
export interface Measurement {
  /** derajat Celsius */
  temperature: number;
  /** persen kelembapan relatif (%RH) */
  humidity: number;
}

/** Baris yang disimpan ke tabel Supabase. */
export interface Reading extends Measurement {
  device_id: string;
  /** Waktu baca menurut jam collector (ISO 8601), bukan waktu insert. */
  created_at: string;
}

/** Sumber data: DR134 asli atau simulator. */
export interface SensorSource {
  readonly label: string;
  read(): Promise<Measurement>;
  close(): Promise<void>;
}

/** Tujuan data: Supabase atau console (dry-run). */
export interface ReadingSink {
  readonly label: string;
  readonly pending: number;
  push(reading: Reading): void;
  flush(): Promise<void>;
}
