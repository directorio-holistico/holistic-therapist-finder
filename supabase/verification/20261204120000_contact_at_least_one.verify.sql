-- Verification of 20261204120000_contact_at_least_one.sql. Run it AFTER the migration. Part 1 only reads. Part 2 changes data inside a
-- transaction that always ends in ROLLBACK (nothing is saved).
-- Verificación de 20261204120000_contact_at_least_one.sql. Correrla DESPUÉS de la migración. La parte 1 solo lee. La parte 2 cambia datos
-- dentro de una transacción que siempre termina en ROLLBACK (no se guarda nada).

-- ===== Part 1 / Parte 1 (read only) =====
-- 1a. The deferred constraint trigger exists. Expected: 1 row, deferrable = true, initially_deferred = true.
-- 1a. Existe el trigger de restricción diferido. Esperado: 1 fila, deferrable = true, initially_deferred = true.
select t.tgname, t.tgdeferrable as deferrable, t.tginitdeferred as initially_deferred
from pg_trigger t
where t.tgrelid = 'public.profile_contacts'::regclass and t.tgname = 'profile_contacts_min_check' and not t.tgisinternal;

-- 1b. The guards do not ask for a phone any more. Expected: guard_mentions_phone_rule = false, min_check_exists = true.
-- 1b. Las guardas ya no piden teléfono. Esperado: guard_mentions_phone_rule = false, min_check_exists = true.
select
  pg_get_functiondef('public.therapist_profiles_guard()'::regprocedure) like '%needs a phone%'  as guard_mentions_phone_rule,
  pg_get_functiondef('public.profile_contacts_guard()'::regprocedure)   like '%cannot lose its phone%' as contacts_guard_mentions_phone_rule,
  exists (select 1 from pg_proc where proname = 'profile_contacts_min_check') as min_check_exists;

-- 1c. No API role can run the new function. Expected: anon = false, authenticated = false.
-- 1c. Ningún rol de la API puede ejecutar la función nueva. Esperado: anon = false, authenticated = false.
select has_function_privilege('anon', 'public.profile_contacts_min_check()', 'execute')          as anon_can_execute,
       has_function_privilege('authenticated', 'public.profile_contacts_min_check()', 'execute') as authenticated_can_execute;

-- 1d. The phone is no longer marked as required. Expected: is_required = false.
-- 1d. El teléfono ya no figura como obligatorio. Esperado: is_required = false.
select code, is_required from public.contact_types where code = 'phone';

-- 1e. No published profile is left without contacts. Expected: 0.
-- 1e. Ningún perfil publicado se quedó sin contactos. Esperado: 0.
select count(*) as published_without_contact
from public.therapist_profiles tp
join public.profile_statuses ps on ps.id = tp.status_id and ps.code = 'published'
where not exists (select 1 from public.profile_contacts pc where pc.profile_id = tp.id);

-- ===== Part 2 / Parte 2 (behavior; ends in ROLLBACK) =====
-- Needs a published profile with at least two contacts (the owner's own, for example). Expected messages (NOTICE):
--   A) OK: deleting every contact of a published profile is rejected
--   B) OK: deleting only the phone is allowed while another contact remains
--   C) OK: replacing every contact in one transaction is allowed
-- Necesita un perfil publicado con al menos dos contactos (el del titular, por ejemplo). Mensajes esperados (NOTICE): los tres de arriba.
begin;
do $$
declare
  p uuid;
begin
  select tp.id into p
    from public.therapist_profiles tp
    join public.profile_statuses ps on ps.id = tp.status_id and ps.code = 'published'
   where (select count(*) from public.profile_contacts pc where pc.profile_id = tp.id) >= 2
   limit 1;
  if p is null then
    raise exception 'no published profile with two contacts: the test cannot run / no hay perfil publicado con dos contactos';
  end if;
  create temp table saved_contacts on commit drop as select * from public.profile_contacts where profile_id = p;

  -- A) deleting every contact must fail when the deferred check runs / borrar todos los contactos debe fallar al correr el control diferido
  begin
    delete from public.profile_contacts where profile_id = p;
    set constraints profile_contacts_min_check immediate;
    raise exception 'TEST FAILED (A): a published profile lost all its contacts';
  exception when sqlstate '23514' then
    raise notice 'A) OK: deleting every contact of a published profile is rejected';
  end;

  -- B) deleting only the phone is allowed while another contact remains / borrar solo el teléfono se permite mientras quede otro contacto
  begin
    set constraints profile_contacts_min_check deferred;
    delete from public.profile_contacts pc using public.contact_types ct
     where pc.profile_id = p and ct.id = pc.contact_type_id and ct.code = 'phone';
    set constraints profile_contacts_min_check immediate;
    raise notice 'B) OK: deleting only the phone is allowed while another contact remains';
    raise exception 'undo B' using errcode = 'P0001';
  exception when sqlstate 'P0001' then
    null;
  end;

  -- C) replacing every contact in the same transaction is allowed / reemplazar todos los contactos en la misma transacción se permite
  begin
    set constraints profile_contacts_min_check deferred;
    delete from public.profile_contacts where profile_id = p;
    insert into public.profile_contacts select * from saved_contacts;
    set constraints profile_contacts_min_check immediate;
    raise notice 'C) OK: replacing every contact in one transaction is allowed';
    raise exception 'undo C' using errcode = 'P0001';
  exception when sqlstate 'P0001' then
    null;
  end;
end
$$;
rollback;
