# 02 - Wiring dan Power

> **Keselamatan**: sisi input HDR-15-5 adalah **100-240 VAC**. Matikan listrik dan pastikan terminal tertutup sebelum menyentuh wiring. Jika ragu, minta bantuan orang yang paham kelistrikan.

## 1. Cek tegangan kerja dulu
HDR-15-5 menghasilkan **5 VDC, maksimal 2.4 A (12 W)**.

| Perangkat | Tegangan kerja umum | Yang harus dilakukan |
|---|---|---|
| USR-DR134 | DC 5-36 V (cek label/manual) | 5 V biasanya masuk |
| Sensor RS485 probe | Beda-beda: ada 5-30 V, ada 9-30 V, ada 12/24 V saja | **Cek label/datasheet sensor** |

Keputusan:
- Jika sensor dan DR134 sama-sama menerima 5 V -> pakai **HDR-15-5**.
- Jika sensor butuh 12 V atau 24 V -> HDR-15-5 **tidak cocok** untuk sensor itu. Pakai **adaptor** 12 V atau 24 V (DR134 juga aman di tegangan itu jika rentangnya 5-36 V). Jangan paksakan 5 V ke sensor yang minimal 9 V; pembacaannya bisa salah atau mati.

Perkiraan beban: sensor + DR134 biasanya di bawah 2 W, jadi kapasitas 12 W lebih dari cukup.

## 2. Wiring power (DC)
```
HDR-15-5            Sensor     DR134
 +V  ----------------+----------+---- V+ / VIN
 -V  ----------------+----------+---- V- / GND
```
- Satukan **GND (V-)** semua perangkat.
- Pakai warna kabel konsisten (merah = +, hitam/biru = -).
- Beri **sekring/MCB kecil** di sisi AC bila memungkinkan.

## 3. Wiring sisi AC ke HDR-15-5
Terminal bertanda **L, N, PE (ground)**. Hubungkan L ke fasa, N ke netral, PE ke ground. Pastikan kabel terkunci kencang.

## 4. Wiring RS485
```
Sensor              DR134
 A (485+) ---------- A (485+)
 B (485-) ---------- B (485-)
```
- Nama bisa beda: A/B, D+/D-, 485+/485-. Cocokkan sesuai label.
- Jika tidak ada respons, **tukar A dan B** (aman, tidak merusak).
- Pakai kabel twisted pair. Pada bus panjang, tambahkan resistor 120 ohm antara A dan B di perangkat paling ujung.
- Pada lab (kabel sependek ini), biasanya tidak perlu terminasi.

## 5. Wiring Ethernet
Kabel LAN dari DR134 ke PC langsung, atau ke switch/router yang sama dengan PC.

## 6. Urutan menyalakan
1. Cek ulang polaritas dan tegangan dengan multimeter **sebelum** menyambung ke perangkat.
2. Nyalakan power. Lihat LED DR134 menyala (Power, Link).
3. Lanjut ke `03-konfigurasi-dr134.md`.
