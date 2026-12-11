-- =====================================================================
-- MA BOITE — Pont Neon Auth / Data API / Storage (après les migrations
-- historiques rejouées avec auth.users -> app_auth.users).
-- Idempotent : peut être rejoué sans risque.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Création du profil à la première connexion
--    Sous Supabase, le trigger on_auth_user_created (sur auth.users)
--    créait le profil à l'inscription. Neon Auth gère ses comptes dans
--    neon_auth."user" : le front appelle ensure_profile() juste après la
--    connexion, ce qui insère le miroir app_auth.users et déclenche le
--    même trigger handle_new_user (invitations, entreprise, profil).
-- ---------------------------------------------------------------------
create or replace function public.ensure_profile(
  p_nom_complet text default null,
  p_entreprise_nom text default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_name text;
begin
  if v_uid is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  if exists (select 1 from app_auth.users where id = v_uid) then
    return;
  end if;

  select u.email, u.name into v_email, v_name from neon_auth."user" u where u.id = v_uid;
  if v_email is null then
    raise exception 'Compte introuvable.' using errcode = 'P0002';
  end if;

  insert into app_auth.users (id, email, raw_user_meta_data)
  values (
    v_uid,
    lower(v_email),
    jsonb_strip_nulls(jsonb_build_object(
      'nom_complet', coalesce(nullif(trim(p_nom_complet), ''), nullif(trim(v_name), '')),
      'entreprise_nom', nullif(trim(p_entreprise_nom), '')
    ))
  )
  on conflict (id) do nothing;
end;
$$;

revoke all on function public.ensure_profile(text, text) from public;
grant execute on function public.ensure_profile(text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Suppression d'un compte : les fonctions hard_delete_* suppriment
--    app_auth.users ; on supprime aussi le compte Neon Auth (sessions et
--    identifiants partent en cascade) pour que l'accès soit vraiment coupé.
-- ---------------------------------------------------------------------
create or replace function app_auth.on_user_deleted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from neon_auth."user" where id = old.id;
  return old;
end;
$$;

drop trigger if exists on_app_user_deleted on app_auth.users;
create trigger on_app_user_deleted
  after delete on app_auth.users
  for each row execute function app_auth.on_user_deleted();

-- ---------------------------------------------------------------------
-- 3. Storage : métadonnées accessibles via la Data API (schéma storage
--    exposé), protégées par les policies RLS d'origine.
-- ---------------------------------------------------------------------
grant usage on schema storage to authenticated;
grant select on storage.buckets to authenticated;
grant select, insert, update, delete on storage.objects to authenticated;

-- ---------------------------------------------------------------------
-- 4. Temps réel par interrogation périodique : les messages lus/modifiés
--    doivent être repérables -> colonne updated_at tenue par trigger.
-- ---------------------------------------------------------------------
alter table public.messages add column if not exists updated_at timestamptz not null default now();
update public.messages set updated_at = created_at where updated_at > created_at;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_messages_touch on public.messages;
create trigger trg_messages_touch
  before update on public.messages
  for each row execute function public.touch_updated_at();

create index if not exists messages_entreprise_updated_idx on public.messages (entreprise_id, updated_at);
create index if not exists notifications_dest_created_idx on public.notifications (destinataire_user_id, created_at);
