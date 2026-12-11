-- =====================================================================
-- MA BOITE — Correctif droits schéma auth (Neon)
-- Sur Neon, le schéma auth (pg_session_jwt) appartient à cloud_admin et
-- le rôle authenticated n'y a pas USAGE : toute policy ou fonction
-- "security invoker" qui appelle auth.uid() échoue avec
-- "permission denied for schema auth". On passe par un wrapper
-- security definer public.auth_uid() et on réécrit les références.
-- Idempotent.
-- =====================================================================

create or replace function public.auth_uid()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$ select auth.uid() $$;

grant execute on function public.auth_uid() to authenticated, anonymous;

-- Fonction utilitaire historique (security invoker) -> wrapper
create or replace function public.current_user_id()
returns uuid
language sql
stable
as $$ select public.auth_uid() $$;

-- Valeur par défaut du propriétaire des fichiers
alter table storage.objects alter column owner set default public.auth_uid();

-- Réécriture de toutes les policies référençant auth.uid()
do $$
declare
  p record;
  v_using text;
  v_check text;
  v_sql text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where coalesce(qual, '') || coalesce(with_check, '') ~ 'auth\.uid\(\)'
  loop
    v_using := replace(p.qual, 'auth.uid()', 'public.auth_uid()');
    v_check := replace(p.with_check, 'auth.uid()', 'public.auth_uid()');
    v_sql := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if v_using is not null then v_sql := v_sql || format(' using (%s)', v_using); end if;
    if v_check is not null then v_sql := v_sql || format(' with check (%s)', v_check); end if;
    execute v_sql;
  end loop;
end;
$$;
