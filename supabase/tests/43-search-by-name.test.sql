-- Search by name: accents and case ignored, any word order, no wildcards, only published profiles, input rules, grants.
-- Búsqueda por nombre: tildes y mayúsculas ignoradas, cualquier orden de palabras, sin comodines, solo perfiles publicados, reglas de entrada, permisos.
-- Run after Reset-LocalDb.ps1 (needs the dev seed) / Ejecutar después de Reset-LocalDb.ps1 (usa el seed).

begin;

insert into auth.users (id, email, email_confirmed_at)
  select ('00000000-0000-0000-0000-0000000043' || k)::uuid, k || '@example.test', now() from unnest(array['a1', 'b2', 'c3', 'd4', 'e5']) k;
insert into public.people (id, auth_user_id, full_name, email)
  select ('10000000-0000-0000-0000-0000000043' || k)::uuid, ('00000000-0000-0000-0000-0000000043' || k)::uuid, 'Persona ' || k, k || '@example.test'
  from unnest(array['a1', 'b2', 'c3', 'd4', 'e5']) k;

create function pg_temp.city(p_name text) returns integer language sql as $$
  select l.id from public.locations l join public.location_translations t on t.location_id = l.id
   join public.languages g on g.id = t.language_id and g.code = 'es'
   join public.location_levels ll on ll.id = l.level_id and ll.code = 'city' where t.name = p_name order by l.id limit 1 $$;

-- Invented names. a1 Lucía Ferrante (oldest approval) | b2 Luciano Pérez | c3 María Núñez | d4 Ana García (newest) | e5 Lucía Oculta (NOT published)
-- Nombres inventados. a1 Lucía Ferrante (aprobación más antigua) | b2 Luciano Pérez | c3 María Núñez | d4 Ana García (la más nueva) | e5 Lucía Oculta (NO publicada)
insert into public.therapist_profiles (id, person_id, status_id, approved_at, location_id, display_name)
  select ('20000000-0000-0000-0000-0000000043' || x.k)::uuid, ('10000000-0000-0000-0000-0000000043' || x.k)::uuid,
         (select id from public.profile_statuses where code = 'unpublished'), now() - make_interval(days => x.d), pg_temp.city('Córdoba'), x.name
  from (values ('a1', 40, 'Lucía Ferrante'), ('b2', 30, 'Luciano Pérez'), ('c3', 20, 'María Núñez'), ('d4', 10, 'Ana García'), ('e5', 5, 'Lucía Oculta')) x(k, d, name);
insert into public.profile_contacts (profile_id, contact_type_id, value)
  select ('20000000-0000-0000-0000-0000000043' || k)::uuid, (select id from public.contact_types where code = 'phone'), '+5435155507' || n
  from unnest(array['a1', 'b2', 'c3', 'd4', 'e5']) with ordinality as u(k, n);
update public.therapist_profiles set status_id = (select id from public.profile_statuses where code = 'published')
  where id in ('20000000-0000-0000-0000-0000000043a1', '20000000-0000-0000-0000-0000000043b2',
               '20000000-0000-0000-0000-0000000043c3', '20000000-0000-0000-0000-0000000043d4');

select set_config('test.t1', (select id::text from public.therapies where is_active order by id limit 1), true),
       set_config('test.inp', (select id::text from public.service_modes where code = 'in_person'), true),
       set_config('test.ind', (select id::text from public.session_formats where code = 'individual'), true);

insert into public.profile_therapies (profile_id, therapy_id, session_minutes)
  select ('20000000-0000-0000-0000-0000000043' || k)::uuid, current_setting('test.t1')::int, 60 from unnest(array['a1', 'b2', 'c3', 'd4']) k;
insert into public.profile_therapy_service_modes (profile_id, therapy_id, service_mode_id)
  select ('20000000-0000-0000-0000-0000000043' || k)::uuid, current_setting('test.t1')::int, current_setting('test.inp')::int from unnest(array['a1', 'b2', 'c3', 'd4']) k;
insert into public.profile_therapy_session_formats (profile_id, therapy_id, session_format_id)
  select ('20000000-0000-0000-0000-0000000043' || k)::uuid, current_setting('test.t1')::int, current_setting('test.ind')::int from unnest(array['a1', 'b2', 'c3', 'd4']) k;

-- as owner: the new function is invoker-rights, anon yes; authenticated, service_role and public no; search_profiles grants unchanged
-- como dueño: la función nueva es de quien llama, anon sí; authenticated, service_role y public no; los permisos de search_profiles no cambian
do $$
declare f text := 'public.search_profiles_by_name(text,integer,integer)';
begin
  if (select prosecdef from pg_proc where oid = f::regprocedure) then raise exception 'search_profiles_by_name must be SECURITY INVOKER'; end if;
  if not has_function_privilege('anon', f, 'execute') then raise exception 'anon cannot run search_profiles_by_name'; end if;
  if has_function_privilege('authenticated', f, 'execute') or has_function_privilege('service_role', f, 'execute') then
    raise exception 'authenticated or service_role can run search_profiles_by_name';
  end if;
  if exists (select 1 from information_schema.routine_privileges where routine_schema = 'public' and routine_name = 'search_profiles_by_name' and grantee = 'PUBLIC') then
    raise exception 'PUBLIC can run search_profiles_by_name';
  end if;
  if not has_function_privilege('anon', 'public.search_profiles(integer,integer,text,integer,integer)', 'execute')
     or has_function_privilege('authenticated', 'public.search_profiles(integer,integer,text,integer,integer)', 'execute') then
    raise exception 'search_profiles grants changed';
  end if;
end $$;

-- as anonymous visitor / como visitante anónimo
set session authorization authenticator;
set role anon;
select set_config('request.jwt.claims', '', true);

do $$
declare
  r text; tc bigint; q text; failed int := 0;
begin
  -- accents and case ignored; the profile that starts with the text goes first, then oldest approval
  -- tildes y mayúsculas ignoradas; primero el que empieza con el texto, luego la aprobación más antigua
  select string_agg(display_name || ':' || result_group, ',' order by ord), max(total_count) into r, tc
    from (select *, row_number() over () as ord from public.search_profiles_by_name('lucia')) s;
  if r <> 'Lucía Ferrante:1,Luciano Pérez:1' or tc <> 2 then raise exception 'lucia: got % / %', r, tc; end if;

  select string_agg(display_name, ',' order by ord) into r from (select *, row_number() over () as ord from public.search_profiles_by_name('LUCÍA')) s;
  if r <> 'Lucía Ferrante,Luciano Pérez' then raise exception 'LUCÍA (upper case, accented): got %', r; end if;

  -- every word must be present, in any order / cada palabra debe estar, en cualquier orden
  select string_agg(display_name, ',') into r from public.search_profiles_by_name('lucia fer');
  if r <> 'Lucía Ferrante' then raise exception 'lucia fer: got %', r; end if;
  select string_agg(display_name, ',') into r from public.search_profiles_by_name('  FERRANTE   lucía ');
  if r <> 'Lucía Ferrante' then raise exception 'ferrante lucía (reversed, extra spaces): got %', r; end if;
  select string_agg(display_name, ',') into r from public.search_profiles_by_name('perez');
  if r <> 'Luciano Pérez' then raise exception 'perez: got %', r; end if;
  select string_agg(display_name, ',') into r from public.search_profiles_by_name('nunez');
  if r <> 'María Núñez' then raise exception 'nunez: got %', r; end if;
  select string_agg(display_name, ',') into r from public.search_profiles_by_name('NÚÑEZ');
  if r <> 'María Núñez' then raise exception 'NÚÑEZ: got %', r; end if;

  -- a match at the start goes first even if its approval is newer: Ana García (newest) before the two that only contain "an"
  -- una coincidencia al principio va primero aunque su aprobación sea más nueva
  select string_agg(display_name, ',' order by ord) into r from (select *, row_number() over () as ord from public.search_profiles_by_name('an')) s;
  if r <> 'Ana García,Lucía Ferrante,Luciano Pérez' then raise exception 'an: got %', r; end if;

  -- an unpublished profile never appears / un perfil no publicado nunca aparece
  if exists (select 1 from public.search_profiles_by_name('oculta')) then raise exception 'an unpublished profile was found'; end if;

  -- nothing found / sin resultados
  if exists (select 1 from public.search_profiles_by_name('zzzz')) then raise exception 'zzzz should find nobody'; end if;

  -- no wildcards: % and _ are plain characters / sin comodines: % y _ son caracteres comunes
  if exists (select 1 from public.search_profiles_by_name('%%')) then raise exception '%% acted as a wildcard'; end if;
  if exists (select 1 from public.search_profiles_by_name('__')) then raise exception '__ acted as a wildcard'; end if;
  if exists (select 1 from public.search_profiles_by_name('l%')) then raise exception 'l%% acted as a wildcard'; end if;

  -- only 5 words count; a text with more words is still safe / solo cuentan 5 palabras; un texto con más sigue siendo seguro
  if exists (select 1 from public.search_profiles_by_name('lucia ferrante x y z w v')) then raise exception 'extra words should not match'; end if;

  -- pagination: total_count is the whole count, the page is cut / paginación: total_count es el total, la página se corta
  select string_agg(display_name, ',' order by ord), max(total_count) into r, tc
    from (select *, row_number() over () as ord from public.search_profiles_by_name('lucia', 1, 1)) s;
  if r <> 'Luciano Pérez' or tc <> 2 then raise exception 'page 2 of lucia: got % / %', r, tc; end if;

  -- the columns of a card come back (no phone, no mail: the view does not have them) / vuelven las columnas de una tarjeta
  select string_agg(city_name || '|' || array_to_string(therapy_ids, ';'), ',') into r from public.search_profiles_by_name('ferrante');
  if r is null or r not like 'Córdoba|%' then raise exception 'card columns: got %', r; end if;

  -- invalid input is rejected with 22023 / la entrada inválida se rechaza con 22023
  foreach q in array array[
    'select * from public.search_profiles_by_name(null)',
    'select * from public.search_profiles_by_name('''')',
    'select * from public.search_profiles_by_name(''   '')',
    'select * from public.search_profiles_by_name(''a'')',
    'select * from public.search_profiles_by_name('' a '')',
    'select * from public.search_profiles_by_name(repeat(''a'', 81))',
    'select * from public.search_profiles_by_name(''lucia'', 0, 0)',
    'select * from public.search_profiles_by_name(''lucia'', 51, 0)',
    'select * from public.search_profiles_by_name(''lucia'', 20, -1)',
    'select * from public.search_profiles_by_name(''lucia'', 20, 10001)',
    'select * from public.search_profiles_by_name(''lucia'', null, 0)',
    'select * from public.search_profiles_by_name(''lucia'', 20, null)'] loop
    begin
      execute q;
      raise exception 'accepted: %', q;
    exception when sqlstate '22023' then failed := failed + 1;
    end;
  end loop;
  if failed <> 12 then raise exception 'expected 12 rejections, got %', failed; end if;

  -- the limits themselves are valid / los límites exactos son válidos
  perform * from public.search_profiles_by_name(repeat('a', 80), 50, 10000);
end $$;

reset role;
reset session authorization;

-- an authenticated user cannot call it (service_role: checked above with has_function_privilege) / un usuario autenticado no puede llamarla (service_role: arriba con has_function_privilege)
set session authorization authenticator;
set role authenticated;
do $$
begin
  begin perform * from public.search_profiles_by_name('lucia'); raise exception 'authenticated could call search_profiles_by_name';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
reset session authorization;

rollback;
select 'OK 43-search-by-name' as result;
