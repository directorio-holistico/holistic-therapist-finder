-- Published therapists per country: only published profiles count, the numbers show up and disappear with the status, and a
-- visitor (anon) reads only numbers (never a name, an id or a contact). SECURITY test of the view public_country_counts.
-- Terapeutas publicados por país: solo cuentan los perfiles publicados, los números aparecen y desaparecen con el estado, y un
-- visitante (anon) lee solo números (nunca un nombre, un id ni un contacto). Prueba de SEGURIDAD de la vista public_country_counts.
-- Run after Reset-LocalDb.ps1 / Ejecutar después de Reset-LocalDb.ps1.

begin;

-- 1) STRUCTURE / ESTRUCTURA
do $$
declare cols text; opts text[];
begin
  select c.reloptions into opts from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname = 'public_country_counts';
  if opts is null or not ('security_invoker=true' = any (opts)) then raise exception 'public_country_counts is not security_invoker'; end if;
  select string_agg(column_name, ',' order by ordinal_position) into cols from information_schema.columns
    where table_schema = 'public' and table_name = 'public_country_counts';
  if cols <> 'country_id,country_name,country_iso,therapist_count' then raise exception 'the columns of public_country_counts changed: %', cols; end if;
  if not has_table_privilege('anon', 'public.public_country_counts', 'SELECT') or not has_table_privilege('authenticated', 'public.public_country_counts', 'SELECT') then
    raise exception 'anon and authenticated must read public_country_counts';
  end if;
  if has_table_privilege('anon', 'public.public_country_counts', 'INSERT') or has_table_privilege('anon', 'public.public_country_counts', 'UPDATE')
     or has_table_privilege('anon', 'public.public_country_counts', 'DELETE') or has_table_privilege('anon', 'public.public_country_counts', 'TRUNCATE') then
    raise exception 'anon can write to public_country_counts';
  end if;
end
$$;

-- 2) A profile in the first city of the seed: unpublished -> not counted; published -> +1; paused -> back to the start
--    Un perfil en la primera ciudad del seed: sin publicar -> no cuenta; publicado -> +1; pausado -> vuelve al inicio
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000041a1', 'cc41@example.test', now());
insert into public.people (id, auth_user_id, full_name, email)
  values ('10000000-0000-0000-0000-0000000041a1', '00000000-0000-0000-0000-0000000041a1', 'Nombre Legal Canario 41', 'canary-41@example.test');

with pick as (
  select l.id as city_id, c.id as country_id
  from public.locations l
  join public.location_levels ll on ll.id = l.level_id and ll.code = 'city'
  join public.locations r on r.id = l.parent_id
  join public.locations c on c.id = r.parent_id
  order by l.id limit 1
)
select set_config('test.city', city_id::text, true), set_config('test.country', country_id::text, true) from pick;

insert into public.therapist_profiles (id, person_id, status_id, approved_at, location_id, display_name, headline, zone, practice_start_year)
  values ('20000000-0000-0000-0000-0000000041a1', '10000000-0000-0000-0000-0000000041a1',
          (select id from public.profile_statuses where code = 'unpublished'), now() - interval '10 days',
          current_setting('test.city')::integer, 'Perfil Conteo 41', 'Titular 41', 'Zona 41', 2015);

-- a published profile needs at least one contact (rule of the database) / un perfil publicado necesita al menos un contacto (regla de la base)
insert into public.profile_contacts (profile_id, contact_type_id, value, accepts_whatsapp)
  values ('20000000-0000-0000-0000-0000000041a1', (select id from public.contact_types where code = 'phone'), '+54 351 555 7741', true);

select set_config('test.base_country', coalesce((select therapist_count from public.public_country_counts where country_id = current_setting('test.country')::integer), 0)::text, true),
       set_config('test.base_total', coalesce((select sum(therapist_count) from public.public_country_counts), 0)::text, true);

do $$
declare cnt integer;
begin
  -- unpublished: nothing changes / sin publicar: no cambia nada
  select coalesce(sum(therapist_count), 0) into cnt from public.public_country_counts;
  if cnt <> current_setting('test.base_total')::integer then raise exception 'an unpublished profile was counted'; end if;
end
$$;

update public.therapist_profiles set status_id = (select id from public.profile_statuses where code = 'published')
 where id = '20000000-0000-0000-0000-0000000041a1';
do $$
begin
  if (select therapist_count from public.public_country_counts where country_id = current_setting('test.country')::integer) <> current_setting('test.base_country')::integer + 1 then
    raise exception 'publishing a profile must add exactly 1 to its country';
  end if;
  if (select sum(therapist_count) from public.public_country_counts) <> current_setting('test.base_total')::integer + 1 then
    raise exception 'publishing a profile must add exactly 1 to the total';
  end if;
  if (select count(*) from public.public_country_counts where country_id is null or therapist_count < 1) <> 0 then
    raise exception 'the view must show only countries with at least 1 published therapist';
  end if;
end
$$;

-- 3) THE VISITOR / EL VISITANTE: reads the numbers, and the total matches the published cards
--    lee los números, y el total coincide con las tarjetas publicadas
set session authorization authenticator;
set role anon;
select set_config('request.jwt.claims', '', true);
do $$
begin
  if (select sum(therapist_count) from public.public_country_counts)
     <> (select count(*) from public.public_profile_cards where country_id is not null) then
    raise exception 'the sum of the counts differs from the published cards with a country';
  end if;
  if (select therapist_count from public.public_country_counts where country_id = current_setting('test.country')::integer) <> current_setting('test.base_country')::integer + 1 then
    raise exception 'anon does not see the published profile in the count';
  end if;
  -- nothing personal can be read through it: the view has no such column / nada personal se lee por ahí: la vista no tiene esa columna
  begin
    execute 'select display_name from public.public_country_counts';
    raise exception 'public_country_counts must not expose a display name';
  exception when undefined_column then null;
  end;
end
$$;
reset role;
reset session authorization;

-- 4) Pausing hides it at once / Pausar lo oculta enseguida
update public.therapist_profiles set status_id = (select id from public.profile_statuses where code = 'paused'), status_reason = 'canary-reason-41'
 where id = '20000000-0000-0000-0000-0000000041a1';
do $$
begin
  if coalesce((select therapist_count from public.public_country_counts where country_id = current_setting('test.country')::integer), 0) <> current_setting('test.base_country')::integer then
    raise exception 'a paused profile must not be counted';
  end if;
end
$$;

rollback;
\echo 'OK: the country counts include only published profiles and expose only numbers / los conteos por país incluyen solo perfiles publicados y exponen solo números'
