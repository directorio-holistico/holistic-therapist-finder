-- Verification of 20261221190000_my_contact_reveals / Verificación de 20261221190000_my_contact_reveals
-- 1) Safety settings (expected: true, false, true, false, false). / Permisos (esperado: true, false, true, false, false).
select (select prosecdef from pg_proc where oid = 'public.my_contact_reveals()'::regprocedure) as security_definer,
       has_function_privilege('anon', 'public.my_contact_reveals()', 'execute') as anon_can_run,
       has_function_privilege('authenticated', 'public.my_contact_reveals()', 'execute') as authenticated_can_run,
       has_function_privilege('service_role', 'public.my_contact_reveals()', 'execute') as service_role_can_run,
       exists (select 1 from information_schema.routine_privileges where routine_schema = 'public' and routine_name = 'my_contact_reveals' and grantee = 'PUBLIC') as public_can_run;

-- 2) Fixed search_path (expected: one row with search_path=pg_catalog, public). / search_path fijo (esperado: una fila).
select proconfig from pg_proc where oid = 'public.my_contact_reveals()'::regprocedure;

-- 3) Nobody else got a permission. Expected: 0 rows. / Nadie más recibió permiso. Esperado: 0 filas.
select grantee, privilege_type from information_schema.routine_privileges
 where routine_schema = 'public' and routine_name = 'my_contact_reveals' and grantee not in ('authenticated', 'postgres');
