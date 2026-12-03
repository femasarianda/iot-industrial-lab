const env = import.meta.env;

const url = (env.VITE_SUPABASE_URL ?? "").trim();
// Key baru: sb_publishable_...; VITE_SUPABASE_ANON_KEY (JWT lama) hanya cadangan.
const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || "").trim();

/** Secret key tidak boleh ada di browser (siapa pun bisa membacanya dari JavaScript). */
export const hasSecretKeyInBrowser = key.startsWith("sb_secret_");

export const appConfig = {
  supabaseUrl: url,
  supabaseKey: key,
  deviceId: (env.VITE_DEVICE_ID ?? "").trim() || "dr134-01",
  table: (env.VITE_SUPABASE_TABLE ?? "").trim() || "iot_sensor_readings",
  seriesRpc: "iot_readings_series",
  expectedIntervalSec: Number(env.VITE_EXPECTED_INTERVAL_SEC) || 5,
} as const;

export const isConfigured = url !== "" && key !== "" && !url.includes("xxxxxxxx") && !hasSecretKeyInBrowser;

export const supabaseHost = (() => {
  try {
    return new URL(url).host;
  } catch {
    return url || "(belum diatur)";
  }
})();
