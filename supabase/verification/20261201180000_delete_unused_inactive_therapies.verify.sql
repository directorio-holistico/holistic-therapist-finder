-- Verification: none of the four deleted therapies remains, and no orphan translations. Expected: 0 and 0.
-- Verificación: no queda ninguna de las cuatro terapias borradas ni traducciones huérfanas. Esperado: 0 y 0.
select count(*) as remaining_deleted_therapies
from public.therapies
where code in ('therapeutic_touch', 'naturopathy', 'dietotherapy', 'dietary_supplements');

select count(*) as orphan_translations
from public.therapy_translations tt
where not exists (select 1 from public.therapies t where t.id = tt.therapy_id);
