-- my_contact_reveals: each therapist reads ONLY the counter of their own profile; a visitor and the service role cannot call it.
-- my_contact_reveals: cada terapeuta lee SOLO el contador de su propio perfil; un visitante y service_role no pueden llamarla.
-- Run after Reset-LocalDb.ps1 (needs the dev seed) / Ejecutar después de Reset-LocalDb.ps1 (usa el seed).

begin;

insert into auth.users (id, email, email_confirmed_at)
  select ('00000000-0000-0000-0000-0000000044' || k)::uuid, k || '@example.test', now() from unnest(array['a1', 'b2', 'c3', 'e5']) k;
-- e5 has a login but NO person row / e5 tiene ingreso pero NO tiene fila en people
insert into public.people (id, auth_user_id, full_name, email)
  select ('10000000-0000-0000-0000-0000000044' || k)::uuid, ('00000000-0000-0000-0000-0000000044' || k)::uuid, 'Persona ' || k, k || '@example.test'
  from unnest(array['a1', 'b2', 'c3']) k;

-- a1 and b2 have a profile; c3 has none / a1 y b2 tienen perfil; c3 no
insert into public.therapist_profiles (id, person_id, status_id, approved_at, location_id, display_name)
  select ('20000000-0000-0000-0000-0000000044' || k)::uuid, ('10000000-0000-0000-0000-0000000044' || k)::uuid,
         (select id from public.profile_statuses where code = 'unpublished'), now() - interval '10 days',
         (select l.id from public.locations l join public.location_levels ll on ll.id = l.level_id where ll.code = 'city' order by l.id limit 1), 'Perfil ' || k
  from unnest(array['a1', 'b2']) k;

-- a1: today 3, 29 days ago 2 (inside the window), 30 days ago 4 (outside), 100 days ago 1  => last_30_days 5, total 10, since today-100
-- b2: today 7                                                                               => last_30_days 7, total 7,  since today
insert into public.contact_reveals (profile_id, day, reveals_count)
  select '20000000-0000-0000-0000-0000000044a1'::uuid, (now() at time zone 'UTC')::date - x.back, x.n
  from (values (0, 3), (29, 2), (30, 4), (100, 1)) x(back, n);
insert into public.contact_reveals (profile_id, day, reveals_count)
  values ('20000000-0000-0000-0000-0000000044b2', (now() at time zone 'UTC')::date, 7);

-- as owner: SECURITY DEFINER with a fixed search_path; authenticated yes; anon, service_role and public no
-- como dueño: SECURITY DEFINER con search_path fijo; authenticated sí; anon, service_role y public no
do $$
declare f text := 'public.my_contact_reveals()';
begin
  if not (select prosecdef from pg_proc where oid = f::regprocedure) then raise exception 'my_contact_reveals must be SECURITY DEFINER'; end if;
  if not exists (select 1 from pg_proc where oid = f::regprocedure and proconfig @> array['search_path=pg_catalog, public']) then
    raise exception 'my_contact_reveals has no fixed search_path';
  end if;
  if not has_function_privilege('authenticated', f, 'execute') then raise exception 'authenticated cannot run my_contact_reveals'; end if;
  if has_function_privilege('anon', f, 'execute') or has_function_privilege('service_role', f, 'execute') then
    raise exception 'anon or service_role can run my_contact_reveals';
  end if;
  if exists (select 1 from information_schema.routine_privileges where routine_schema = 'public' and routine_name = 'my_contact_reveals' and grantee = 'PUBLIC') then
    raise exception 'PUBLIC can run my_contact_reveals';
  end if;
end $$;

-- user A: sees only their own numbers / usuario A: ve solo sus números
set session authorization authenticator;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000044a1","role":"authenticated"}', true);
do $$
declare s record; today date := (now() at time zone 'UTC')::date;
begin
  select * into s from public.my_contact_reveals();
  if s.last_30_days <> 5 or s.total <> 10 or s.since <> today - 100 then
    raise exception 'user A: got % / % / %', s.last_30_days, s.total, s.since;
  end if;
  -- the table itself stays closed to a therapist (only the admin reads it) / la tabla sigue cerrada para un terapeuta (solo la lee el admin)
  if exists (select 1 from public.contact_reveals) then raise exception 'user A can read contact_reveals directly'; end if;
end $$;
reset role;
reset session authorization;

-- user B: a different number, never A's / usuario B: otro número, nunca el de A
set session authorization authenticator;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000044b2","role":"authenticated"}', true);
do $$
declare s record; today date := (now() at time zone 'UTC')::date;
begin
  select * into s from public.my_contact_reveals();
  if s.last_30_days <> 7 or s.total <> 7 or s.since <> today then
    raise exception 'user B: got % / % / %', s.last_30_days, s.total, s.since;
  end if;
end $$;
reset role;
reset session authorization;

-- user C has a person but no profile: zeros and no date / usuario C tiene persona pero no perfil: ceros y sin fecha
set session authorization authenticator;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000044c3","role":"authenticated"}', true);
do $$
declare s record;
begin
  select * into s from public.my_contact_reveals();
  if s.last_30_days <> 0 or s.total <> 0 or s.since is not null then
    raise exception 'user C (no profile): got % / % / %', s.last_30_days, s.total, s.since;
  end if;
end $$;
reset role;
reset session authorization;

-- user E has a login but no person: refused with 42501 / usuario E tiene ingreso pero no persona: se rechaza con 42501
set session authorization authenticator;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000044e5","role":"authenticated"}', true);
do $$
begin
  begin perform * from public.my_contact_reveals(); raise exception 'a login without a person could call my_contact_reveals';
  exception when sqlstate '42501' then null; end;
end $$;
reset role;
reset session authorization;

-- a visitor (anon) cannot call it / un visitante (anon) no puede llamarla
set session authorization authenticator;
set role anon;
select set_config('request.jwt.claims', '', true);
do $$
begin
  begin perform * from public.my_contact_reveals(); raise exception 'anon could call my_contact_reveals';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
reset session authorization;

rollback;
select 'OK 44-my-contact-reveals' as result;
