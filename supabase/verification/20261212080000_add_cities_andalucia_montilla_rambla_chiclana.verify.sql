-- Verification: each of the three cities exists exactly once, active, under the region "Andalucía", España. Expected: 3 rows, each with count 1.
-- Verificación: cada una de las tres ciudades existe exactamente una vez, activa, bajo la región "Andalucía", España. Esperado: 3 filas, cada una con cantidad 1.
select ct.name as ciudad, count(*) as cantidad
from public.locations c
join public.location_levels cl on cl.id = c.level_id and cl.code = 'city'
join public.location_translations ct on ct.location_id = c.id and ct.language_id = (select id from public.languages where code = 'es')
join public.locations r on r.id = c.parent_id
join public.location_translations rt on rt.location_id = r.id and rt.language_id = ct.language_id
join public.location_translations pt on pt.location_id = r.parent_id and pt.language_id = ct.language_id
where c.is_active
  and ct.name in ('Montilla', 'La Rambla', 'Chiclana de la Frontera')
  and rt.name = 'Andalucía' and pt.name = 'España'
group by ct.name
order by ct.name;
