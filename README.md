# IoT Industrial Lab

Latihan membangun monitoring suhu & kelembapan dengan standar industri.

## Perangkat
| Perangkat | Fungsi |
|---|---|
| MEAN WELL HDR-15-5 | PSU DIN-rail, input 85-264 VAC, output **5 VDC / 2.4 A** |
| Sensor T/H RS485 probe | Mengukur suhu & RH, bicara **Modbus RTU** lewat RS485 |
| PUSR USR-DR134 | Converter serial (RS485) <-> Ethernet, mode Modbus TCP <-> RTU |
| Adaptor DC | Cadangan jika PSU tidak dipakai |

## Arsitektur

```
[Sensor T/H] --RS485 (A/B)--> [USR-DR134] --Modbus TCP--> [collector Node.js] --> [Supabase] --realtime--> [Dashboard React]
     ^                             ^
     +---------- 5V dari HDR-15-5 -+
```

## Quick start

```bash
npm install                 # sekali, di root
npm run collector:dry       # tes baca sensor (tanpa simpan)
npm run collector           # baca sensor -> Supabase
npm run dashboard           # http://localhost:5173
```

Sebelumnya: jalankan `supabase/migrations/001_iot_sensor_readings.sql` di Supabase SQL Editor, lalu isi key di `collector/.env` dan `dashboard/.env` (detail: `docs/04-collector-supabase-dashboard.md`).

## Roadmap latihan
1. **Fase 0** - Baca `docs/01-konsep-komunikasi.md` (teori).
2. **Fase 1** - Wiring & power: `docs/02-wiring-dan-power.md`.
3. **Fase 2** - Konfigurasi DR134 + tes baca sensor (QModMaster): `docs/03-konfigurasi-dr134.md`. ✅
4. **Fase 3** - Collector Node.js + Supabase + dashboard realtime: `docs/04-collector-supabase-dashboard.md`.

## Struktur
```
collector/   Node.js + TypeScript: Modbus TCP -> Supabase
dashboard/   Vite + React + TypeScript + Tailwind + Recharts
supabase/    SQL migration (tabel, RLS, realtime, fungsi agregasi)
docs/        panduan
src/         skrip Python (tes Modbus RTU mentah, mode transparan)
```

## Checklist sebelum menyalakan
- [ ] Tegangan kerja sensor dan DR134 sudah dicek di datasheet/label (jangan asumsi)
- [ ] Polaritas V+/V- benar
- [ ] A ke A, B ke B (jika data kosong, tukar)
- [ ] Baudrate, parity, dan alamat slave sensor sudah diketahui
