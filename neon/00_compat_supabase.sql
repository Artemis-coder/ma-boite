-- =====================================================================
-- MA BOITE — Couche de compatibilité Supabase -> Neon
-- Recrée les objets Supabase dont dépendent les migrations historiques
-- (supabase/migrations) pour pouvoir les rejouer telles quelles sur Neon.
--   * rôles anon / service_role (cibles de GRANT dans les migrations)
--   * app_auth.users (remplace auth.users, schéma réservé sur Neon) : miroir des comptes Neon Auth (neon_auth."user"),
--     alimenté par public.ensure_profile() à la première connexion.
--   * storage.buckets / storage.objects / storage.foldername :
--     métadonnées des fichiers (contenu dans Neon Object Storage), avec
--     les mêmes policies RLS que sous Supabase, vérifiées par /api/storage.
--   * publication supabase_realtime (référencée par 0033).
-- auth.uid() est fourni nativement par l'extension pg_session_jwt.
-- =====================================================================

do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;

create schema if not exists app_auth;
create table if not exists app_auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id),
  name text not null,
  owner uuid default auth.uid(),
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket_id, name)
);
alter table storage.objects enable row level security;

create or replace function storage.foldername(name text)
returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:greatest(array_length(string_to_array(name, '/'), 1) - 1, 0)]
$$;
create or replace function storage.filename(name text)
returns text language sql immutable as $$
  select (string_to_array(name, '/'))[array_length(string_to_array(name, '/'), 1)]
$$;

do $$ begin create publication supabase_realtime; exception when duplicate_object then null; end $$;
