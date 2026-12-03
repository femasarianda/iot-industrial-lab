-- =====================================================================
-- IoT Industrial Lab: tabel & fungsi untuk data sensor suhu/kelembapan
-- Jalankan di Supabase Dashboard > SQL Editor > New query > Run.
-- Aman dijalankan ulang (idempotent). Semua objek memakai prefix iot_
-- supaya tidak bentrok dengan tabel lain di project yang sama.
-- =====================================================================

-- 1. Tabel data mentah ----------------------------------------------------
create table if not exists public.iot_sensor_readings (
  id          bigint generated always as identity primary key,
  device_id   text        not null,
  temperature real        not null check (temperature between -40 and 125),
  humidity    real        not null check (humidity between 0 and 100),
  created_at  timestamptz not null default now()
);

comment on table public.iot_sensor_readings is
  'Data sensor T/H RS485 via USR-DR134. Ditulis oleh collector Node.js (service role).';

-- Hampir semua query: "data device X dalam rentang waktu Y"
create index if not exists iot_sensor_readings_device_time_idx
  on public.iot_sensor_readings (device_id, created_at desc);

-- 2a. Hak akses tabel (GRANT) --------------------------------------------
-- Project Supabase baru TIDAK otomatis memberi akses tabel baru ke role API.
-- Tanpa ini error-nya: "permission denied for table iot_sensor_readings".
-- GRANT = boleh menyentuh tabel; RLS (di bawah) = baris mana yang boleh.
grant select on public.iot_sensor_readings to anon, authenticated;
grant select, insert on public.iot_sensor_readings to service_role;

-- 2b. Keamanan (Row Level Security) --------------------------------------
-- Dashboard memakai publishable key (sb_publishable_, role anon) -> hanya boleh MEMBACA.
-- Collector memakai secret key (sb_secret_, role service_role) -> melewati RLS, boleh INSERT.
alter table public.iot_sensor_readings enable row level security;

drop policy if exists "iot_readings_public_read" on public.iot_sensor_readings;
create policy "iot_readings_public_read"
  on public.iot_sensor_readings
  for select
  to anon, authenticated
  using (true);

-- 3. Realtime: kirim event INSERT ke dashboard ----------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'iot_sensor_readings'
  ) then
    alter publication supabase_realtime add table public.iot_sensor_readings;
  end if;
end $$;

-- 4. Agregasi untuk grafik -----------------------------------------------
-- Data 7 hari @5 detik = ~120 ribu baris; terlalu banyak untuk browser dan
-- melebihi batas 1000 baris/request PostgREST. Fungsi ini merangkum data
-- per "bucket" waktu (mis. 30 menit) -> avg/min/max per bucket.
create or replace function public.iot_readings_series(
  p_device_id      text,
  p_from           timestamptz,
  p_to             timestamptz default now(),
  p_bucket_seconds integer     default 60
)
returns table (
  bucket          timestamptz,
  temperature_avg real,
  temperature_min real,
  temperature_max real,
  humidity_avg    real,
  humidity_min    real,
  humidity_max    real,
  samples         integer
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    date_bin(make_interval(secs => greatest(p_bucket_seconds, 1)), r.created_at, timestamptz '2000-01-01 00:00:00+00') as bucket,
    avg(r.temperature)::real,
    min(r.temperature),
    max(r.temperature),
    avg(r.humidity)::real,
    min(r.humidity),
    max(r.humidity),
    count(*)::integer
  from public.iot_sensor_readings r
  where r.device_id = p_device_id
    and r.created_at >= p_from
    and r.created_at <  p_to
  group by 1
  order by 1;
$$;

grant execute on function public.iot_readings_series(text, timestamptz, timestamptz, integer)
  to anon, authenticated;

-- 5. (Opsional) Hapus data lebih tua dari 30 hari setiap malam -----------
-- Aktifkan extension pg_cron dulu (Database > Extensions), lalu jalankan:
--
-- select cron.schedule(
--   'iot-readings-retention',
--   '15 2 * * *',
--   $$delete from public.iot_sensor_readings where created_at < now() - interval '30 days'$$
-- );
