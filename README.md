# IoT Industrial Lab

Latihan membangun monitoring suhu & kelembapan dengan standar industri.

## Perangkat
| Perangkat | Fungsi |
|---|---|
| MEAN WELL HDR-15-5 | PSU DIN-rail, input 85-264 VAC, output **5 VDC / 2.4 A** |
| Sensor T/H RS485 probe | Mengukur suhu & RH, bicara **Modbus RTU** lewat RS485 |
| PUSR USR-DR134 | Converter serial (RS485) <-> Ethernet |
| Adaptor DC | Cadangan jika PSU tidak dipakai |

## Arsitektur

```
[Sensor T/H] --RS485 (A/B)--> [USR-DR134] --Ethernet/TCP--> [PC / PLC / Gateway] --MQTT--> [Broker] --> [Dashboard]
     ^                             ^
     +---------- 5V dari HDR-15-5 -+
```

## Roadmap latihan
1. **Fase 0** - Baca `docs/01-konsep-komunikasi.md` (teori).
2. **Fase 1** - Wiring & power: `docs/02-wiring-dan-power.md`.
3. **Fase 2** - Konfigurasi DR134 + tes baca sensor: `docs/03-konfigurasi-dr134.md`, lalu jalankan `src/read_sensor.py`.
4. **Fase 3** - Kirim data ke MQTT (Mosquitto) dan buat dashboard (Node-RED / Grafana). Belum dibuat; kita kerjakan setelah Fase 2 jalan.

## Struktur
```
docs/   panduan
src/    skrip Python
```

## Checklist sebelum menyalakan
- [ ] Tegangan kerja sensor dan DR134 sudah dicek di datasheet/label (jangan asumsi)
- [ ] Polaritas V+/V- benar
- [ ] A ke A, B ke B (jika data kosong, tukar)
- [ ] Baudrate, parity, dan alamat slave sensor sudah diketahui
