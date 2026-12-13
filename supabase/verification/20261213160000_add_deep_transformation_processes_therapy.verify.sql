-- Verification for 20261213160000_add_deep_transformation_processes_therapy.sql. Read-only (part 3 runs inside a transaction that is rolled back).
-- Verificación de 20261213160000_add_deep_transformation_processes_therapy.sql. Solo lectura (la parte 3 corre dentro de una transacción con ROLLBACK).
-- Run each part as its own query: the Supabase editor shows only the last result. / Correr cada parte como consulta aparte.

-- PART 1 / PARTE 1. Expected: 1 row (deep_transformation_processes, "Procesos de transformación profunda", active).
-- Esperado: 1 fila (deep_transformation_processes, "Procesos de transformación profunda", activa).
select t.id, t.code, tt.name, tt.short_name, t.is_active, t.sort_order
from public.therapies t
join public.therapy_translations tt on tt.therapy_id = t.id
join public.languages l on l.id = tt.language_id and l.code = 'es'
where t.code = 'deep_transformation_processes';

-- PART 2 / PARTE 2. Expected: problems = 0 (no other therapy carries this name, and no repeated names in the whole catalog).
-- Esperado: problems = 0 (ninguna otra terapia tiene este nombre, y no hay nombres repetidos en todo el catálogo).
select (select count(*) from public.therapy_translations tt join public.therapies t on t.id = tt.therapy_id
         where lower(tt.name) = 'procesos de transformación profunda' and t.code <> 'deep_transformation_processes')
     + (select count(*) from (select 1 from public.therapy_translations group by language_id, lower(name) having count(*) > 1) d)
       as problems;

-- PART 3 / PARTE 3. Anonymous read of the catalog. Expected: sees_new = 1 and sees_hidden = 0.
-- Lectura anónima del catálogo. Esperado: sees_new = 1 y sees_hidden = 0.
begin;
set local role anon;
select
  (select count(*) from public.therapies t
     join public.therapy_translations tt on tt.therapy_id = t.id
    where t.code = 'deep_transformation_processes' and tt.name = 'Procesos de transformación profunda') as sees_new,
  (select count(*) from public.therapies where not is_active) as sees_hidden;
rollback;
