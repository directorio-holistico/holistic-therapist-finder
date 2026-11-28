-- Verification (run once): expected result: 10 active cities under Canarias, España, with no repeated name.
-- Verificación (correr una vez): resultado esperado: 10 ciudades activas bajo Canarias, España, sin nombres repetidos.
select count(*) as canarias_cities, count(distinct ct.name) as distinct_names
from public.locations c
join public.location_levels cl on cl.id = c.level_id and cl.code = 'city'
join public.location_translations ct on ct.location_id = c.id and ct.language_id = (select id from public.languages where code = 'es')
join public.locations r on r.id = c.parent_id
join public.location_translations rt on rt.location_id = r.id and rt.language_id = ct.language_id
join public.location_translations pt on pt.location_id = r.parent_id and pt.language_id = ct.language_id
where c.is_active and rt.name = 'Canarias' and pt.name = 'España';
