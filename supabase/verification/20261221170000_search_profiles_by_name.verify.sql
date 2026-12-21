-- Verification of 20261221170000_search_profiles_by_name / Verificación de 20261221170000_search_profiles_by_name
-- 1) Safety settings (expected: false, true, false, false). / Permisos (esperado: false, true, false, false).
select (select prosecdef from pg_proc where oid = 'public.search_profiles_by_name(text,integer,integer)'::regprocedure) as security_definer,
       has_function_privilege('anon', 'public.search_profiles_by_name(text,integer,integer)', 'execute') as anon_can_run,
       has_function_privilege('authenticated', 'public.search_profiles_by_name(text,integer,integer)', 'execute') as authenticated_can_run,
       has_function_privilege('service_role', 'public.search_profiles_by_name(text,integer,integer)', 'execute') as service_role_can_run;

-- 2) PUBLIC has no permission on it. Expected: 0 rows. / PUBLIC no tiene permiso. Esperado: 0 filas.
select grantee, privilege_type from information_schema.routine_privileges
 where routine_schema = 'public' and routine_name = 'search_profiles_by_name' and grantee not in ('anon', 'postgres');

-- 3) A wildcard is plain text, not a pattern. Expected: wildcard_matches = 0.
-- Un comodín es texto común, no un patrón. Esperado: wildcard_matches = 0.
select count(*) as wildcard_matches from public.search_profiles_by_name('%%');

-- 4) Same published profiles as the general search. Expected: only_in_name_search = 0.
-- Mismos perfiles publicados que la búsqueda general. Esperado: only_in_name_search = 0.
select count(*) as only_in_name_search
from public.search_profiles_by_name('an', 50, 0) n
where n.profile_id not in (select profile_id from public.public_profile_cards);
