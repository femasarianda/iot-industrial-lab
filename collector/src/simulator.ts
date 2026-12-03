import type { Measurement, SensorSource } from "./types.ts";

const round1 = (v: number) => Math.round(v * 10) / 10;
const noise = (amplitude: number) => (Math.random() * 2 - 1) * amplitude;

/**
 * Sensor palsu untuk mengembangkan dashboard tanpa hardware.
 * Pola mirip ruangan ber-AC: suhu berayun pelan (siklus kompresor),
 * kelembapan bergerak berlawanan arah dengan suhu.
 */
export class SimulatedSource implements SensorSource {
  readonly label = "Simulator (data palsu)";
  #t0 = Date.now();

  async read(): Promise<Measurement> {
    const minutes = (Date.now() - this.#t0) / 60_000;
    const compressor = Math.sin((2 * Math.PI * minutes) / 12);
    const drift = Math.sin((2 * Math.PI * minutes) / 90);

    const temperature = 25.6 + 0.7 * compressor + 0.4 * drift + noise(0.08);
    const humidity = 67 - 2.2 * (temperature - 25.6) + 1.2 * drift + noise(0.3);

    return { temperature: round1(temperature), humidity: round1(Math.min(100, Math.max(0, humidity))) };
  }

  async close(): Promise<void> {}
}
