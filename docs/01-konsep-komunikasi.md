# 01 - Konsep Komunikasi Industri

Kuncinya: pahami **lapisan**. Banyak orang bingung karena RS485, Modbus, dan TCP dianggap satu hal.

## Peta lapisan

| Lapisan | Pertanyaan | Contoh |
|---|---|---|
| **Fisik** | Sinyal listrik seperti apa, kabel apa? | RS232, RS485, Ethernet (RJ45) |
| **Protokol data** | Format pesan & aturan tanya-jawab? | Modbus RTU, Modbus TCP |
| **Transport jaringan** | Bagaimana paket dikirim antar komputer? | TCP/IP |
| **Aplikasi/IoT** | Bagaimana data dipublish ke sistem lain? | MQTT, HTTP, OPC UA |

Di project ini:
```
Sensor --[RS485 + Modbus RTU]--> DR134 --[Ethernet + TCP]--> PC --[MQTT]--> Dashboard
```

## 1. Komunikasi serial
Data dikirim **bit demi bit** lewat satu jalur. Parameternya harus sama di kedua sisi:
- **Baudrate**: kecepatan (9600, 19200, 115200 bps)
- **Data bits**: biasanya 8
- **Parity**: None / Even / Odd
- **Stop bits**: 1 atau 2
- Ditulis singkat: `9600 8N1` = 9600 bps, 8 data bit, No parity, 1 stop bit

| Standar | Sinyal | Jarak | Node | Catatan |
|---|---|---|---|---|
| RS232 | Single-ended | ~15 m | 2 (point-to-point) | Port COM lama |
| RS422 | Diferensial, 4 kabel | 1200 m | 1 pengirim, banyak penerima | Jarang |
| **RS485** | Diferensial, 2 kabel (A/B) | 1200 m | s.d. 32 (lebih dengan transceiver modern) | Standar industri, half-duplex |

**RS485 penting diingat**
- Hanya **fisik**; tidak menentukan format pesan.
- Half-duplex: satu pihak bicara pada satu waktu.
- Pakai kabel **twisted pair**, topologi **bus** (daisy chain, bukan bintang).
- **Terminasi 120 ohm** di dua ujung bus jika kabel panjang atau baudrate tinggi.
- Kabel pendek (beberapa meter) dengan 1 sensor biasanya jalan tanpa terminasi.

## 2. Modbus
Protokol **master-slave** (client-server). Master bertanya, slave menjawab. Slave tidak pernah bicara duluan.

- **Slave address** (1-247): identitas tiap sensor di bus.
- **Function code**: aksi yang diminta.
  - `0x03` Read Holding Registers
  - `0x04` Read Input Registers (biasanya data sensor)
  - `0x06` / `0x10` Write register (ubah alamat, baudrate, offset kalibrasi)
- **Register**: kotak data 16-bit. Nilai suhu sering disimpan x10 (mis. `253` = 25.3 C).

### Modbus RTU (di serial/RS485)
Frame biner:
```
[Addr 1B][Func 1B][Data ...][CRC16 2B]
```
Contoh tanya: baca 2 input register mulai alamat 0 dari slave 1:
```
01 04 00 00 00 02 71 CB
```
CRC16 dipakai untuk mendeteksi data rusak.

### Modbus TCP (di Ethernet)
Frame sama, tapi **tanpa CRC** dan dengan header MBAP 7 byte, lewat TCP port **502**.

### Peran DR134
DR134 bisa bekerja dalam beberapa mode:
- **Transparent**: byte dari TCP diteruskan apa adanya ke serial (kamu kirim frame Modbus RTU lewat TCP).
- **Modbus RTU <-> Modbus TCP**: DR134 menerjemahkan, jadi PC/PLC bisa memakai Modbus TCP murni.

Skrip latihan memakai mode transparent supaya kamu melihat frame RTU dan CRC secara langsung.

## 3. Protokol lain yang akan sering ditemui
| Protokol | Kegunaan |
|---|---|
| **Modbus RTU/TCP** | Paling umum untuk sensor & PLC |
| **4-20 mA / 0-10 V** | Analog, bukan protokol digital |
| **MQTT** | Pub/sub ringan untuk IoT ke cloud/dashboard |
| **OPC UA** | Standar interoperabilitas industri modern (SCADA/MES) |
| **PROFINET / EtherNet/IP** | Industrial Ethernet di ekosistem Siemens / Rockwell |
| **HART, CAN, Profibus** | Instrumentasi proses dan otomotif/mesin |

## 4. Konsep jaringan yang perlu tahu
- **IP address, subnet, gateway**: DR134 dan PC harus satu subnet (mis. `192.168.0.x`).
- **Port**: nomor "pintu" layanan. Modbus TCP = 502; DR134 punya port sendiri yang kamu atur.
- **TCP Server vs Client**: pada mode TCP Server, DR134 menunggu dihubungi PC. Pada TCP Client, DR134 yang menghubungi server.

## 5. Istilah cepat
- **Master/Client**: pihak yang bertanya (PC, PLC).
- **Slave/Server**: pihak yang menjawab (sensor).
- **Polling**: master bertanya berkala (mis. tiap 5 detik).
- **Gateway**: perangkat penerjemah antar protokol/media (DR134 adalah salah satunya).
- **Register map**: tabel di datasheet sensor yang menyatakan register mana berisi apa. **Selalu baca ini dulu.**
