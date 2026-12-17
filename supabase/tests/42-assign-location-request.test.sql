-- Admin "Assign city": who can run it, what it changes (request + payload key location_id, all or nothing) and what it refuses.
-- "Asignar ciudad" del admin: quién la ejecuta, qué cambia (pedido + clave location_id, todo o nada) y qué rechaza.
-- SECURITY test of assign_location_request. Run after Reset-LocalDb.ps1 / Prueba de SEGURIDAD. Ejecutar después de Reset-LocalDb.ps1.

begin;

-- a1: pending revision WITHOUT city + open request (the normal case) / revisión pendiente SIN ciudad + pedido abierto (caso normal)
-- a2: only a DRAFT revision + open request / solo un borrador + pedido abierto
-- a3: pending revision that ALREADY has a city + open request / pendiente que YA tiene ciudad + pedido abierto
-- a4: pending revision without city + open request (wrong-region test) / pendiente sin ciudad (prueba de región equivocada)
-- ad: administrator / administrador
insert into auth.users (id, email, email_confirmed_at)
  select ('00000000-0000-0000-0000-0000000042' || k)::uuid, k || '@example.test', now() from unnest(array['a1','a2','a3','a4','ad']) k;
insert into public.people (id, auth_user_id, full_name, email)
  select ('10000000-0000-0000-0000-0000000042' || k)::uuid, ('00000000-0000-0000-0000-0000000042' || k)::uuid, 'Persona ' || k, k || '@example.test'
  from unnest(array['a1','a2','a3','a4','ad']) k;
insert into public.person_roles (person_id, role_id)
  select '10000000-0000-0000-0000-0000000042ad'::uuid, id from public.roles where code = 'admin';
insert into public.therapist_profiles (id, person_id, status_id)
  select ('20000000-0000-0000-0000-0000000042' || k)::uuid, ('10000000-0000-0000-0000-0000000042' || k)::uuid,
         (select id from public.profile_statuses where code = 'unpublished')
  from unnest(array['a1','a2','a3','a4']) k;

create temp table ids as
  select (select l.id from public.locations l join public.location_levels ll on ll.id = l.level_id
          join public.location_translations lt on lt.location_id = l.id and lt.name = 'Río Negro'
          where ll.code = 'region' limit 1) as region_id,
         (select l.id from public.locations l join public.location_levels ll on ll.id = l.level_id
          join public.location_translations lt on lt.location_id = l.id and lt.name = 'Cinco Saltos'
          where ll.code = 'city' limit 1) as city_id,
         null::integer as other_city_id;
-- a city under ANOTHER region / una ciudad bajo OTRA región
update ids set other_city_id = (select l.id from public.locations l join public.location_levels ll on ll.id = l.level_id
                                where ll.code = 'city' and l.is_active and l.parent_id <> ids.region_id order by l.id limit 1);
grant select on ids to public;

insert into public.profile_revisions (id, profile_id, status_id, payload, submitted_at, due_at)
  select ('30000000-0000-0000-0000-0000000042' || x.k)::uuid, ('20000000-0000-0000-0000-0000000042' || x.k)::uuid,
         (select id from public.revision_statuses where code = x.status), x.payload::jsonb,
         case when x.status = 'draft' then null else now() end,
         case when x.status = 'draft' then null else now() + interval '3 days' end
  from (values ('a1', 'pending_review', '{"headline":"Acompaño procesos de calma","zone":"Centro"}'),
               ('a2', 'draft',          '{"headline":"Borrador"}'),
               ('a3', 'pending_review', '{"headline":"Ya tiene ciudad"}'),
               ('a4', 'pending_review', '{"headline":"Sin ciudad"}')) x(k, status, payload);
update public.profile_revisions
   set payload = jsonb_set(payload, '{location_id}', to_jsonb((select city_id from ids)))
 where id = '30000000-0000-0000-0000-0000000042a3';
insert into public.location_requests (profile_id, region_id, city_name)
  select ('20000000-0000-0000-0000-0000000042' || k)::uuid, (select region_id from ids), 'Ciudad pedida ' || k
  from unnest(array['a1','a2','a3','a4']) k;

-- 1) ANON cannot execute it / ANON no la ejecuta
set session authorization authenticator;
set role anon;
select set_config('request.jwt.claims', '', true);
do $$
begin
  begin
    perform public.assign_location_request(1, 1);
    raise exception 'anon must not execute assign_location_request';
  exception when insufficient_privilege then null;
  end;
end
$$;
reset role;
reset session authorization;

-- 2) A THERAPIST (owner of the profile) cannot execute it, and nothing changes / Un TERAPEUTA (dueño del perfil) no la ejecuta y nada cambia
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000042a1","role":"authenticated"}', true);
do $$
declare req bigint := (select id from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a1');
begin
  begin
    perform public.assign_location_request(req, (select city_id from ids));
    raise exception 'a therapist must not execute assign_location_request';
  exception when insufficient_privilege then null;
  end;
end
$$;
reset role;
reset session authorization;
do $$
begin
  if (select resolved_at from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a1') is not null
     or (select payload ? 'location_id' from public.profile_revisions where id = '30000000-0000-0000-0000-0000000042a1') then
    raise exception 'a refused call must change nothing';
  end if;
end
$$;

-- 3) The ADMIN assigns the city / El ADMIN asigna la ciudad
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000042ad","role":"authenticated"}', true);
do $$
declare req bigint := (select id from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a1');
begin
  perform public.assign_location_request(req, (select city_id from ids));
end
$$;
reset role;
reset session authorization;
do $$
declare r public.location_requests%rowtype; p jsonb;
begin
  select * into r from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a1';
  select payload into p from public.profile_revisions where id = '30000000-0000-0000-0000-0000000042a1';
  if r.resolved_at is null or r.resolved_location_id <> (select city_id from ids)
     or r.resolved_by_person_id <> '10000000-0000-0000-0000-0000000042ad' then
    raise exception 'the request must be closed with the city and the administrator';
  end if;
  if (p ->> 'location_id')::integer <> (select city_id from ids) then
    raise exception 'the pending revision must carry the city';
  end if;
  if p ->> 'headline' <> 'Acompaño procesos de calma' or p ->> 'zone' <> 'Centro' then
    raise exception 'the rest of the payload must stay as the therapist wrote it';
  end if;
  if (select status_id from public.profile_revisions where id = '30000000-0000-0000-0000-0000000042a1')
     <> (select id from public.revision_statuses where code = 'pending_review') then
    raise exception 'the revision must stay pending (the decision is still the administrators)';
  end if;
end
$$;

-- 4) Refusals, each one changes NOTHING / Rechazos, ninguno cambia NADA
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000042ad","role":"authenticated"}', true);
do $$
declare
  r1 bigint := (select id from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a1');
  r2 bigint := (select id from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a2');
  r3 bigint := (select id from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a3');
  r4 bigint := (select id from public.location_requests where profile_id = '20000000-0000-0000-0000-0000000042a4');
begin
  -- already resolved / ya resuelto
  begin perform public.assign_location_request(r1, (select city_id from ids)); raise exception 'a resolved request must be refused';
  exception when sqlstate '55000' then null; end;
  -- only a draft: the therapist can still edit it / solo borrador: el terapeuta aún lo edita
  begin perform public.assign_location_request(r2, (select city_id from ids)); raise exception 'a draft must be refused';
  exception when sqlstate '55000' then null; end;
  -- the revision already has a city: never overwritten / la revisión ya tiene ciudad: nunca se pisa
  begin perform public.assign_location_request(r3, (select city_id from ids)); raise exception 'an existing city must not be overwritten';
  exception when sqlstate '55000' then null; end;
  -- a city under another region / una ciudad de otra región
  begin perform public.assign_location_request(r4, (select other_city_id from ids)); raise exception 'a city of another region must be refused';
  exception when sqlstate '22023' then null; end;
  -- a region is not a city / una región no es una ciudad
  begin perform public.assign_location_request(r4, (select region_id from ids)); raise exception 'a region must be refused';
  exception when sqlstate '22023' then null; end;
  -- unknown request / pedido inexistente
  begin perform public.assign_location_request(-1, (select city_id from ids)); raise exception 'an unknown request must be refused';
  exception when sqlstate 'P0002' then null; end;
end
$$;
reset role;
reset session authorization;

-- after the refusals the open requests are still open and the payloads untouched / tras los rechazos, los pedidos siguen abiertos y los payloads intactos
do $$
begin
  if (select count(*) from public.location_requests where profile_id::text like '20000000-0000-0000-0000-0000000042a%' and resolved_at is null) <> 3 then
    raise exception 'the 3 refused requests must stay open';
  end if;
  if (select (payload ? 'location_id') from public.profile_revisions where id = '30000000-0000-0000-0000-0000000042a2')
     or (select (payload ? 'location_id') from public.profile_revisions where id = '30000000-0000-0000-0000-0000000042a4') then
    raise exception 'a refused call must not write location_id';
  end if;
  if (select (payload ->> 'location_id')::integer from public.profile_revisions where id = '30000000-0000-0000-0000-0000000042a3') <> (select city_id from ids) then
    raise exception 'the city that was already there must stay';
  end if;
end
$$;

-- the audit log recorded the closing with column names only / la auditoría registró el cierre solo con nombres de columnas
do $$
begin
  if not exists (select 1 from public.audit_log where table_name = 'location_requests' and operation = 'UPDATE') then
    raise exception 'the audit log must record the closing of the request';
  end if;
end
$$;

rollback;
\echo 'OK: assign_location_request behaves as designed / assign_location_request se comporta como se diseñó'
