import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { appConfig, isConfigured } from "./config.ts";

const client: SupabaseClient | null = isConfigured
  ? createClient(appConfig.supabaseUrl, appConfig.supabaseKey, {
      auth: { persistSession: false },
      realtime: { params: { eventsPerSecond: 10 } },
    })
  : null;

/** Dipanggil hanya setelah App memastikan `isConfigured`. */
export function db(): SupabaseClient {
  if (!client) throw new Error("Supabase belum dikonfigurasi (lihat dashboard/.env)");
  return client;
}
