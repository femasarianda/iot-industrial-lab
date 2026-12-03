import { type Config, loadConfig } from "./config.ts";
import { errorMessage, log } from "./logger.ts";
import { ModbusTcpSource } from "./modbus.ts";
import { ConsoleSink, SupabaseSink } from "./sink.ts";
import { SimulatedSource } from "./simulator.ts";
import type { ReadingSink, SensorSource } from "./types.ts";

const MAX_BACKOFF_MS = 30_000;

let config: Config;
try {
  config = loadConfig();
} catch (err) {
  log.error(`Konfigurasi tidak valid: ${errorMessage(err)}`);
  process.exit(1);
}

const source: SensorSource = config.simulate ? new SimulatedSource() : new ModbusTcpSource(config.modbus);
const sink: ReadingSink = config.dryRun
  ? new ConsoleSink()
  : new SupabaseSink({ ...config.supabase, bufferMax: config.bufferMax });

log.info("IoT Industrial Lab collector");
log.info(`  Sumber   : ${source.label}`);
log.info(`  Tujuan   : ${sink.label}`);
log.info(`  Device   : ${config.deviceId}, interval ${config.pollIntervalMs / 1000} s`);
log.info("Tekan Ctrl+C untuk berhenti.\n");

let timer: NodeJS.Timeout | undefined;
let stopping = false;
let readFailures = 0;
let sinkHealthy = true;

async function tick(): Promise<void> {
  const startedAt = Date.now();

  try {
    const m = await source.read();
    if (readFailures > 0) log.info(`Sensor kembali terbaca setelah ${readFailures}x gagal`);
    readFailures = 0;
    sink.push({ device_id: config.deviceId, ...m, created_at: new Date(startedAt).toISOString() });
    const queued = sink.pending > 1 ? `  (antrian ${sink.pending})` : "";
    log.info(`T ${m.temperature.toFixed(1)} °C   RH ${m.humidity.toFixed(1)} %${queued}`);
  } catch (err) {
    readFailures++;
    log.warn(`Gagal baca sensor (${readFailures}x): ${errorMessage(err)}`);
    if (readFailures === 3) {
      log.warn("Cek: kabel LAN, ping DR134, Working Mode = Modbus Simple Protocol Conversion, QModMaster sudah disconnect?");
    }
  }

  try {
    await sink.flush();
    if (!sinkHealthy) log.info("Koneksi Supabase pulih, antrian terkirim");
    sinkHealthy = true;
  } catch (err) {
    if (sinkHealthy) log.warn(`${errorMessage(err)}. Data ditahan di antrian dan dikirim ulang nanti.`);
    sinkHealthy = false;
  }

  if (stopping) return;
  const delay =
    readFailures > 0
      ? Math.min(config.pollIntervalMs * 2 ** Math.min(readFailures - 1, 5), MAX_BACKOFF_MS)
      : Math.max(0, config.pollIntervalMs - (Date.now() - startedAt));
  timer = setTimeout(() => void tick(), delay);
}

async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  clearTimeout(timer);
  log.info(`${signal} diterima, menutup...`);
  try {
    await sink.flush();
  } catch (err) {
    log.warn(`${sink.pending} data belum terkirim: ${errorMessage(err)}`);
  }
  await source.close();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

void tick();
