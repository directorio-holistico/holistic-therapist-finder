-- Verification for 20261213170000_public_country_counts_view.sql. Read-only (part 3 runs inside a transaction that is rolled back).
-- Verificación de 20261213170000_public_country_counts_view.sql. Solo lectura (la parte 3 corre dentro de una transacción con ROLLBACK).
-- Run each part as its own query: the Supabase editor shows only the last result. / Correr cada parte como consulta aparte.

-- PART 1 / PARTE 1. Expected: 1 row, reloptions = {security_invoker=true}, and the columns country_id, country_name, country_iso, therapist_count.
-- Esperado: 1 fila, reloptions = {security_invoker=true}, y las columnas country_id, country_name, country_iso, therapist_count.
select c.relname, c.reloptions,
       (select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns
         where table_schema = 'public' and table_name = 'public_country_counts') as columns
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relname = 'public_country_counts';

-- PART 2 / PARTE 2. What anon and authenticated may do with the view. Expected: exactly 2 rows, both SELECT (anon and authenticated).
-- Qué pueden hacer anon y authenticated con la vista. Esperado: exactamente 2 filas, ambas SELECT (anon y authenticated).
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'public_country_counts' and grantee in ('anon', 'authenticated', 'public')
order by grantee, privilege_type;

-- PART 3 / PARTE 3. Anonymous read. Expected: one row per country with published therapists, and same_total = true
-- (the sum of the counts equals the published profiles that have a country).
-- Lectura anónima. Esperado: una fila por país con terapeutas publicados, y same_total = true
-- (la suma de las cantidades es igual a los perfiles publicados que tienen país).
begin;
set local role anon;
select country_iso, country_name, therapist_count,
       (select sum(therapist_count) from public.public_country_counts)
         = (select count(*) from public.public_profile_cards where country_id is not null) as same_total
from public.public_country_counts
order by therapist_count desc, country_name;
rollback;
