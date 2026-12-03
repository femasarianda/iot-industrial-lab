export type FunctionCode = 3 | 4;

export interface ModbusOptions {
  host: string;
  port: number;
  unitId: number;
  functionCode: FunctionCode;
  startRegister: number;
  scale: number;
  timeoutMs: number;
}

export interface Config {
  modbus: ModbusOptions;
  pollIntervalMs: number;
  deviceId: string;
  simulate: boolean;
  dryRun: boolean;
  supabase: { url: string; serviceKey: string; table: string };
  bufferMax: number;
}

function readNumber(name: string, fallback: number, range: { min?: number; max?: number } = {}): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`${name} harus berupa angka, dapat "${raw}"`);
  if (range.min !== undefined && value < range.min) throw new Error(`${name} minimal ${range.min}, dapat ${value}`);
  if (range.max !== undefined && value > range.max) throw new Error(`${name} maksimal ${range.max}, dapat ${value}`);
  return value;
}

function readBool(name: string, fallback: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  return ["1", "true", "yes", "on"].includes(raw);
}

function readString(name: string, fallback: string): string {
  const raw = process.env[name]?.trim();
  return raw ? raw : fallback;
}

export function loadConfig(argv: string[] = process.argv.slice(2)): Config {
  const functionCode = readNumber("MODBUS_FUNCTION", 3);
  if (functionCode !== 3 && functionCode !== 4) {
    throw new Error(`MODBUS_FUNCTION harus 3 atau 4, dapat ${functionCode}`);
  }

  const url = readString("SUPABASE_URL", "");
  // Key baru: sb_secret_...; SUPABASE_SERVICE_ROLE_KEY (JWT lama) hanya cadangan
  // sampai legacy key dimatikan Supabase (awal 2027).
  const serviceKey = readString("SUPABASE_SECRET_KEY", "") || readString("SUPABASE_SERVICE_ROLE_KEY", "");
  if (serviceKey.startsWith("sb_publishable_")) {
    throw new Error(
      "SUPABASE_SECRET_KEY berisi publishable key. Collector butuh SECRET key (sb_secret_...) agar boleh INSERT.",
    );
  }
  const hasSupabase = url !== "" && serviceKey !== "" && !url.includes("xxxxxxxx");

  return {
    modbus: {
      host: readString("DR134_HOST", "192.168.1.9"),
      port: readNumber("DR134_PORT", 502, { min: 1, max: 65535 }),
      unitId: readNumber("MODBUS_UNIT_ID", 1, { min: 1, max: 247 }),
      functionCode,
      startRegister: readNumber("MODBUS_START_REGISTER", 0, { min: 0, max: 65535 }),
      scale: readNumber("MODBUS_SCALE", 10, { min: 1 }),
      timeoutMs: readNumber("MODBUS_TIMEOUT_MS", 2000, { min: 200 }),
    },
    pollIntervalMs: readNumber("POLL_INTERVAL_MS", 5000, { min: 1000 }),
    deviceId: readString("DEVICE_ID", "dr134-01"),
    simulate: argv.includes("--simulate") || readBool("SIMULATE", false),
    dryRun: argv.includes("--dry-run") || !hasSupabase,
    supabase: { url, serviceKey, table: readString("SUPABASE_TABLE", "iot_sensor_readings") },
    bufferMax: readNumber("BUFFER_MAX", 5000, { min: 10 }),
  };
}
