# 04 - Collector Node.js, Supabase, dan Dashboard Realtime

## Arsitektur

```
[Sensor T/H] --RS485/Modbus RTU--> [USR-DR134] --Modbus TCP :502--> [collector (Node.js)]
                                                                          | insert (secret key)
                                                                          v
                                   [dashboard (React)] <--realtime-- [Supabase Postgres]
                                         ^  publishable key, hanya SELECT
```

| Bagian | Folder | Tugas |
|---|---|---|
| Collector | `collector/` | Baca 2 register sensor tiap 5 dtk lewat DR134, validasi, simpan ke Supabase. Antrian di memori kalau internet putus. |
| Database | `supabase/migrations/` | Tabel `iot_sensor_readings`, RLS (publik hanya baca), realtime, fungsi agregasi `iot_readings_series()`. |
| Dashboard | `dashboard/` | Vite + React + TypeScript + Tailwind + Recharts. Ringkasan live, grafik, alarm, riwayat + ekspor CSV, pengaturan ambang. |

**Collector membaca DR134 langsung lewat Modbus TCP (library `modbus-serial`)**, sama seperti yang dilakukan QModMaster. Collector tidak membaca dari QModMaster dan tidak dari web config `http://192.168.1.9` (halaman itu hanya untuk konfigurasi).

## Peta register sensor (hasil tes QModMaster)

| Item | Nilai |
|---|---|
| IP / port DR134 | `192.168.1.9` : `502` |
| Mode DR134 | EDGE Gateway > Working Mode = **Modbus Simple Protocol Conversion** |
| Serial | 4800 8N1 |
| Slave ID | 1 |
| Function | 03 (Read Holding Registers) |
| Register 0x0000 | Kelembapan x10 (690 = 69,0 %RH) |
| Register 0x0001 | Suhu x10, signed (250 = 25,0 °C) |
| Register 0x0002 | 0 (tidak dipakai) |

> Di QModMaster (Base Addr 1) register 0x0000 ditulis "Start Address 1". Di kode (`modbus-serial`) alamatnya 0-based, jadi `0`.

## Langkah 1 - Siapkan Supabase (sekali saja)

1. Buka project Supabase > **SQL Editor** > New query.
2. Tempel isi `supabase/migrations/001_iot_sensor_readings.sql` > **Run**.
   Semua objek memakai prefix `iot_`, jadi tabel dummy lain di project yang sama tidak tersentuh.
3. **Project Settings > API Keys**, catat:
   - **Publishable key** (`sb_publishable_...`) -> untuk dashboard
   - **Secret key** (`sb_secret_...`, klik *Reveal*) -> untuk collector (**rahasia**, jangan di-commit, jangan ditaruh di dashboard)

   > Legacy key `anon` / `service_role` (JWT `eyJ...`) akan dipensiunkan Supabase awal 2027. Project ini sudah memakai key baru; nama variabel lama (`VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) masih dibaca sebagai cadangan. Setelah collector & dashboard jalan dengan key baru, legacy key boleh dinonaktifkan di halaman API Keys.

## Langkah 2 - Install

```bash
npm install        # di root project, sekali untuk collector + dashboard
```

## Langkah 3 - Jalankan collector

Isi `collector/.env` (sudah dibuat, tinggal isi `SUPABASE_SECRET_KEY`).

```bash
npm run collector:dry   # tes baca sensor saja, tidak menyimpan
npm run collector       # baca sensor + simpan ke Supabase
npm run collector:sim   # tanpa hardware: data simulasi (berguna saat di rumah)
```

Output normal:
```
[11.25.54] T 23.6 °C   RH 71.8 %
[11.25.59] T 23.6 °C   RH 71.9 %
```

Catatan:
- **Tutup / Disconnect QModMaster** saat collector jalan. Dua master yang bertanya bersamaan lewat DR134 bisa saling tabrak dan menimbulkan timeout.
- Kalau internet putus, data ditahan di memori (maks `BUFFER_MAX`) lalu dikirim saat pulih.
- Kalau sensor gagal dibaca, collector mencoba lagi dengan jeda bertahap (maks 30 dtk).

## Langkah 4 - Jalankan dashboard

Isi `VITE_SUPABASE_PUBLISHABLE_KEY` di `dashboard/.env`, lalu:

```bash
npm run dashboard       # buka http://localhost:5173
```

Fitur:
- **Ringkasan**: suhu & kelembapan live + status ambang, tren dalam rentang, titik embun, kelembapan absolut, risiko kondensasi, status perangkat (online / terlambat / offline), grafik 15 mnt - 7 hari (rata-rata + area min-maks + garis ambang), daftar alarm & kejadian.
- **Riwayat data**: tabel per pembacaan, paginasi, ekspor CSV.
- **Pengaturan**: ambang alarm (disimpan di browser), tema terang/gelap/sistem.

## Kenapa desainnya begini

| Keputusan | Alasan |
|---|---|
| Insert langsung ke Supabase, tanpa API sendiri | Supabase sudah menyediakan REST API + realtime. Satu komponen lebih sedikit untuk dirawat. |
| `created_at` diisi collector | Waktu = saat sensor dibaca, bukan saat data sampai (penting kalau data sempat tertahan di antrian). |
| Fungsi `iot_readings_series()` | 7 hari @5 dtk = ~120 ribu baris. Database merangkum jadi ~336 titik; browser tetap ringan dan tidak kena batas 1000 baris/request. |
| RLS: publik hanya SELECT | Publishable key memang publik (ada di JavaScript browser). Tanpa RLS, siapa pun bisa menulis/menghapus data. |
| Suhu & kelembapan di 2 grafik terpisah | Satuan berbeda; satu grafik dengan dua sumbu Y menyesatkan pembaca. |
| Garis terputus saat data hilang | Jujur menunjukkan collector sempat mati, bukan menyambung garis palsu. |

## Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| Collector `Timed out` | QModMaster masih connect, Working Mode bukan Simple Protocol Conversion, kabel A/B |
| Collector `ECONNREFUSED` / timeout koneksi | IP Ethernet 3 bukan 192.168.1.x, kabel LAN, DR134 mati |
| `Supabase: relation ... does not exist` | SQL migration belum dijalankan |
| `permission denied for table iot_sensor_readings` | Role API belum diberi GRANT (project Supabase baru tidak otomatis). Jalankan ulang migration versi terbaru (bagian 2a). |
| `Supabase: Invalid API key` | Salah key, atau publishable key dipakai di collector (harus secret key `sb_secret_...`) |
| Dashboard "Gagal mengambil data" | Migration belum dijalankan / publishable key salah |
| Dashboard "Realtime gagal" | Bagian realtime di SQL (`supabase_realtime`) belum jalan, atau jaringan memblokir WebSocket |
| Grafik kosong tapi kartu live terisi | Data lebih tua dari rentang yang dipilih; pilih rentang lebih panjang |
