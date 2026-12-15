-- Verification for 20261215190000_add_four_therapies.sql. Read-only (part 3 runs inside a transaction that is rolled back).
-- Verificación de 20261215190000_add_four_therapies.sql. Solo lectura (la parte 3 corre dentro de una transacción con ROLLBACK).
-- Run each part as its own query: the Supabase editor shows only the last result. / Correr cada parte como consulta aparte.

-- PART 1 / PARTE 1. Expected: 4 rows, all active (sort_order is shown only for information).
-- Esperado: 4 filas, todas activas (el sort_order se muestra solo como dato).
select t.id, t.code, tt.name, tt.short_name, t.is_active, t.sort_order
from public.therapies t
join public.therapy_translations tt on tt.therapy_id = t.id
join public.languages l on l.id = tt.language_id and l.code = 'es'
where t.code in ('egyptian_pendulums', 'radionic_tables', 'tameana', 'psychology')
order by t.code;

-- PART 2 / PARTE 2. Expected: problems = 0 (each code has exactly one Spanish name, and no repeated names in the whole catalog).
-- Esperado: problems = 0 (cada código tiene un único nombre en español, y no hay nombres repetidos en todo el catálogo).
select (select count(*) from public.therapies t
         where t.code in ('egyptian_pendulums', 'radionic_tables', 'tameana', 'psychology')
           and (select count(*) from public.therapy_translations tt
                 join public.languages l on l.id = tt.language_id and l.code = 'es'
                where tt.therapy_id = t.id) <> 1)
     + (select count(*) from (select 1 from public.therapy_translations group by language_id, lower(name) having count(*) > 1) d)
       as problems;

-- PART 3 / PARTE 3. Anonymous read of the catalog. Expected: sees_four = 4 and sees_hidden = 0.
-- Lectura anónima del catálogo. Esperado: sees_four = 4 y sees_hidden = 0.
begin;
set local role anon;
select
  (select count(*) from public.therapies t
     join public.therapy_translations tt on tt.therapy_id = t.id
    where (t.code, tt.name) in (('egyptian_pendulums', 'Péndulos egipcios'), ('radionic_tables', 'Mesas radiónicas'),
                                ('tameana', 'Tameana'), ('psychology', 'Psicología'))) as sees_four,
  (select count(*) from public.therapies where not is_active) as sees_hidden;
rollback;
