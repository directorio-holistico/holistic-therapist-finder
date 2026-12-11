-- Verification for 20261211140000_add_sanacion_restricted_terms.sql. Read-only (part 3 runs inside a transaction that is rolled back).
-- Verificación de 20261211140000_add_sanacion_restricted_terms.sql. Solo lectura (la parte 3 corre dentro de una transacción con ROLLBACK).
-- Run each part as its own query: the Supabase editor shows only the last result. / Correr cada parte como consulta aparte.

-- PART 1 / PARTE 1. Expected: 6 rows (sanacion, sanaciones, sanar, sanamos, sanador, sanadora), all is_active = true
-- (unless the admin deactivated one on purpose).
-- Esperado: 6 filas (las seis palabras), todas con is_active = true (salvo que el admin haya desactivado alguna a propósito).
select id, term, is_active, note
from public.restricted_terms
where term in ('sanacion', 'sanaciones', 'sanar', 'sanamos', 'sanador', 'sanadora')
order by term;

-- PART 2 / PARTE 2. Expected: problems = 0 (every term in the table is stored normalized: lower case, no accents, trimmed).
-- Esperado: problems = 0 (todos los términos de la tabla están normalizados: minúsculas, sin tildes, sin espacios en los bordes).
select count(*) as problems
from public.restricted_terms
where term <> btrim(public.normalize_text(term));

-- PART 3 / PARTE 3. Anonymous access. Expected: anon_reading_denied = ok (anon can neither read the table nor call the checker).
-- Acceso anónimo. Esperado: anon_reading_denied = ok (anon no puede leer la tabla ni llamar a la función de revisión).
begin;
set local role anon;
do $$
declare denied boolean;
begin
  denied := false;
  begin perform 1 from public.restricted_terms; exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'anon can read restricted_terms'; end if;
  denied := false;
  begin perform public.find_restricted_terms('sanacion'); exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'anon can run find_restricted_terms'; end if;
end
$$;
select 'ok' as anon_reading_denied;
rollback;
