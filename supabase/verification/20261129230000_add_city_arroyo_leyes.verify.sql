-- Verification: exactly one active city "Arroyo Leyes" under the region "Santa Fe", Argentina. / Verificación: exactamente una ciudad activa "Arroyo Leyes" bajo la región "Santa Fe", Argentina.
select count(*) as arroyo_leyes_cities
from public.locations c
join public.location_levels cl on cl.id = c.level_id and cl.code = 'city'
join public.location_translations ct on ct.location_id = c.id and ct.language_id = (select id from public.languages where code = 'es')
join public.locations r on r.id = c.parent_id
join public.location_translations rt on rt.location_id = r.id and rt.language_id = ct.language_id
join public.location_translations pt on pt.location_id = r.parent_id and pt.language_id = ct.language_id
where c.is_active and ct.name = 'Arroyo Leyes' and rt.name = 'Santa Fe' and pt.name = 'Argentina';
