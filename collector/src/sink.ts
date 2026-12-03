import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { log } from "./logger.ts";
import type { Reading, ReadingSink } from "./types.ts";

const BATCH_SIZE = 500;

/**
 * Menyimpan data ke Supabase dengan antrian di memori:
 * kalau internet/Supabase putus, data ditahan lalu dikirim ulang saat pulih.
 */
export class SupabaseSink implements ReadingSink {
  readonly label: string;
  #client: SupabaseClient;
  #table: string;
  #max: number;
  #queue: Reading[] = [];

  constructor(opts: { url: string; serviceKey: string; table: string; bufferMax: number }) {
    this.#client = createClient(opts.url, opts.serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    this.#table = opts.table;
    this.#max = opts.bufferMax;
    this.label = `Supabase ${new URL(opts.url).host} -> tabel ${opts.table}`;
  }

  get pending(): number {
    return this.#queue.length;
  }

  push(reading: Reading): void {
    this.#queue.push(reading);
    const overflow = this.#queue.length - this.#max;
    if (overflow > 0) {
      this.#queue.splice(0, overflow);
      log.warn(`Antrian penuh, ${overflow} data terlama dibuang`);
    }
  }

  async flush(): Promise<void> {
    while (this.#queue.length > 0) {
      const batch = this.#queue.slice(0, BATCH_SIZE);
      const { error } = await this.#client.from(this.#table).insert(batch);
      if (error) {
        const hint = error.hint ? ` (${error.hint})` : "";
        throw new Error(`Supabase: ${error.message}${hint}`);
      }
      this.#queue.splice(0, batch.length);
    }
  }
}

/** Mode dry-run: tidak menyimpan apa pun, hanya untuk tes baca sensor. */
export class ConsoleSink implements ReadingSink {
  readonly label = "dry-run (tidak disimpan, hanya ditampilkan)";
  readonly pending = 0;
  push(): void {}
  async flush(): Promise<void> {}
}
