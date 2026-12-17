-- Read-only checks for the REAL project after applying 20261217010000 / Solo lectura, proyecto REAL.
-- Expected / Esperado: 1 row; security_definer=true; fixed_search_path set; anon_can=false; auth_can=true; service_role_can=false.
select p.proname,
       p.prosecdef as security_definer,
       p.proconfig as fixed_search_path,
       has_function_privilege('anon', p.oid, 'execute') as anon_can,
       has_function_privilege('authenticated', p.oid, 'execute') as auth_can,
       has_function_privilege('service_role', p.oid, 'execute') as service_role_can
  from pg_proc p
 where p.pronamespace = 'public'::regnamespace and p.proname = 'assign_location_request';
