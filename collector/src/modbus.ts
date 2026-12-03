import modbusSerial from "modbus-serial";
import type { ModbusOptions } from "./config.ts";

// modbus-serial adalah paket CommonJS: dari ESM, kelasnya ada di `.default`.
const ModbusRTU = modbusSerial.default;
import type { Measurement, SensorSource } from "./types.ts";

/** Register Modbus 16-bit tidak bertanda -> bertanda (suhu bisa negatif). */
const toInt16 = (value: number) => (value > 0x7fff ? value - 0x10000 : value);

/**
 * Peta register sensor (sudah diverifikasi dengan QModMaster):
 *   offset 0 -> kelembapan x10  (690 = 69.0 %RH)
 *   offset 1 -> suhu x10, signed (250 = 25.0 °C)
 */
export function decodeRegisters(data: number[], scale: number): Measurement {
  if (data.length < 2) throw new Error(`Balasan hanya ${data.length} register, butuh 2`);
  const humidity = data[0] / scale;
  const temperature = toInt16(data[1]) / scale;

  // Nilai di luar batas fisik sensor = data rusak (noise, register salah), jangan disimpan.
  if (humidity < 0 || humidity > 100) throw new Error(`Kelembapan tidak masuk akal: ${humidity} %RH`);
  if (temperature < -40 || temperature > 125) throw new Error(`Suhu tidak masuk akal: ${temperature} °C`);
  return { humidity, temperature };
}

function withTimeout<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} timeout setelah ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Membaca sensor lewat USR-DR134 dalam mode Modbus TCP <-> RTU. */
export class ModbusTcpSource implements SensorSource {
  readonly label: string;
  #client = new ModbusRTU();
  #opts: ModbusOptions;

  constructor(opts: ModbusOptions) {
    this.#opts = opts;
    this.label = `Modbus TCP ${opts.host}:${opts.port} (unit ${opts.unitId}, FC0${opts.functionCode})`;
  }

  async read(): Promise<Measurement> {
    const { host, port, unitId, timeoutMs, functionCode, startRegister, scale } = this.#opts;
    try {
      if (!this.#client.isOpen) {
        await withTimeout(this.#client.connectTCP(host, { port }), timeoutMs, `Koneksi ke ${host}:${port}`);
        this.#client.setID(unitId);
        this.#client.setTimeout(timeoutMs);
      }
      const result =
        functionCode === 4
          ? await this.#client.readInputRegisters(startRegister, 2)
          : await this.#client.readHoldingRegisters(startRegister, 2);
      return decodeRegisters(result.data, scale);
    } catch (err) {
      // Koneksi bisa setengah putus: buang client lama, sambung ulang di siklus berikutnya.
      await this.#reset();
      throw err;
    }
  }

  async close(): Promise<void> {
    await this.#reset();
  }

  async #reset(): Promise<void> {
    const old = this.#client;
    this.#client = new ModbusRTU();
    if (!old.isOpen) return;
    await withTimeout(new Promise<void>((resolve) => old.close(() => resolve())), 1000, "Menutup koneksi").catch(
      () => undefined,
    );
  }
}
