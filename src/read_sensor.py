"""Baca sensor Modbus RTU lewat USR-DR134 (mode TCP Server + transparent).

Tanpa dependensi eksternal: frame Modbus RTU dan CRC16 dibuat manual
supaya terlihat jelas cara kerja protokolnya.

Contoh:
    python read_sensor.py --host 192.168.0.7 --port 8899 --slave 1 --func 4 --start 1 --count 2
"""
import argparse
import socket
import struct
import sys
import time


def crc16_modbus(data: bytes) -> int:
    crc = 0xFFFF
    for b in data:
        crc ^= b
        for _ in range(8):
            crc = (crc >> 1) ^ 0xA001 if crc & 1 else crc >> 1
    return crc


def build_request(slave: int, func: int, start: int, count: int) -> bytes:
    body = struct.pack(">BBHH", slave, func, start, count)
    return body + struct.pack("<H", crc16_modbus(body))  # CRC: low byte dulu


def read_response(sock: socket.socket, expected_len: int, timeout: float) -> bytes:
    sock.settimeout(timeout)
    buf = b""
    deadline = time.time() + timeout
    while len(buf) < expected_len and time.time() < deadline:
        try:
            chunk = sock.recv(256)
        except socket.timeout:
            break
        if not chunk:
            break
        buf += chunk
        # Exception response hanya 5 byte
        if len(buf) >= 5 and buf[1] & 0x80:
            break
    return buf


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--host", required=True)
    p.add_argument("--port", type=int, required=True)
    p.add_argument("--slave", type=int, default=1)
    p.add_argument("--func", type=int, default=4, choices=[3, 4])
    p.add_argument("--start", type=int, default=1)
    p.add_argument("--count", type=int, default=2)
    p.add_argument("--scale", type=float, default=10.0, help="pembagi nilai mentah")
    p.add_argument("--timeout", type=float, default=2.0)
    p.add_argument("--loop", type=float, default=0, help="ulangi tiap N detik (0 = sekali)")
    a = p.parse_args()

    req = build_request(a.slave, a.func, a.start, a.count)
    expected = 5 + 2 * a.count  # addr+func+bytecount + data + crc2

    with socket.create_connection((a.host, a.port), timeout=a.timeout) as s:
        while True:
            s.sendall(req)
            print(f"TX: {req.hex(' ')}")
            resp = read_response(s, expected, a.timeout)
            print(f"RX: {resp.hex(' ') if resp else '(kosong)'}")

            if not resp:
                print("Tidak ada balasan: cek A/B, baudrate, slave address, power sensor.")
            elif len(resp) < 5:
                print("Balasan terlalu pendek.")
            elif crc16_modbus(resp[:-2]) != struct.unpack("<H", resp[-2:])[0]:
                print("CRC error: cek baudrate/kabel/noise.")
            elif resp[1] & 0x80:
                print(f"Modbus exception code: {resp[2]:02X}")
            else:
                n = resp[2] // 2
                regs = struct.unpack(f">{n}H", resp[3:3 + 2 * n])
                # ubah ke signed 16-bit (suhu bisa negatif)
                regs = [r - 65536 if r > 32767 else r for r in regs]
                print(f"Register mentah: {regs}")
                print(f"Nilai (/{a.scale:g}): {[r / a.scale for r in regs]}")

            if a.loop <= 0:
                break
            time.sleep(a.loop)
    return 0


if __name__ == "__main__":
    sys.exit(main())
