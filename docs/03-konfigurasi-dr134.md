# 03 - Konfigurasi USR-DR134 dan Tes Baca Sensor

> Nilai default di bawah adalah yang umum untuk produk PUSR. **Verifikasi dengan manual DR134 milikmu**, lalu catat nilai aslinya di tabel akhir dokumen ini.

## 1. Kumpulkan info sensor (dari datasheet)
| Parameter | Nilai | 
|---|---|
| Slave address | ? (default sering 1) |
| Baudrate / format | ? (sering 9600 8N1) |
| Function code baca | ? (0x03 atau 0x04) |
| Register suhu | ? (mis. 0x0001) |
| Register humidity | ? (mis. 0x0002) |
| Skala | ? (sering nilai / 10) |

## 2. Atur PC
Hubungkan DR134 ke PC via LAN. Set IP PC statis di subnet yang sama dengan DR134 (default IP DR134 biasanya `192.168.0.7`, jadi PC misalnya `192.168.0.100`, subnet `255.255.255.0`). Jika tidak yakin, gunakan tool PUSR (**USR-M0 / setup software**) untuk mencari perangkat di jaringan.

## 3. Atur DR134 (lewat web atau software PUSR)
- **Serial port**: samakan dengan sensor (baudrate, 8, parity, 1).
- **Work mode**: `TCP Server`
- **Local port**: misal `8899` (atau port default yang tertera)
- **Protocol/transparent**: mode **transparent** (tanpa konversi Modbus)
- Simpan dan restart perangkat.

## 4. Tes konektivitas
```
ping 192.168.0.7
```

## 5. Jalankan skrip
```
python src/read_sensor.py --host 192.168.0.7 --port 8899 --slave 1 --func 4 --start 1 --count 2
```
Output yang diharapkan: data mentah (hex), nilai register, dan hasil bagi 10.

Jika sensormu memakai function 3 atau register berbeda, ubah argumen sesuai datasheet.

## 6. Troubleshooting
| Gejala | Kemungkinan penyebab |
|---|---|
| Ping gagal | IP/subnet PC salah, kabel LAN, DR134 belum nyala |
| Connection refused / timeout | Port salah, mode bukan TCP Server, firewall |
| Konek tapi tidak ada balasan | A/B terbalik, baudrate/parity salah, slave address salah, sensor kurang tegangan |
| Balasan CRC error | Noise, baudrate mismatch, kabel buruk |
| Nilai aneh | Skala/register salah (cek register map) |
| Exception code balasan | `02` alamat register ilegal, `01` function tidak didukung |

## 7. Catatan konfigurasi milikmu
| Item | Nilai |
|---|---|
| IP DR134 | `192.168.1.9` (sudah diubah mentor, bukan default) |
| IP PC | `192.168.1.100/24` di adapter **Ethernet 3** (USB LAN ASIX AX88179) |
| Port | `502`, Work Mode `TCP Server` |
| Mode protokol | EDGE Gateway > **Modbus Simple Protocol Conversion** (setting asli mentor: Modbus Custom Polling) |
| Serial | 4800 8N1 |
| Slave address | 1 |
| Register map | FC03: 0x0000 = RH x10, 0x0001 = suhu x10 (signed) |

> Dengan mode Modbus Simple Protocol Conversion, skrip `src/read_sensor.py` (Modbus RTU mentah / transparan) **tidak** cocok. Pakai QModMaster atau collector Node.js (`docs/04-...`).
