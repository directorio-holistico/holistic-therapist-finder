-- Add the city "Córdoba" under the region "Andalucía", España (a therapist asked for it and it was not in the catalog). Not to be confused
-- with the Argentine region/city of the same name: the parent here is Andalucía.
-- Agrega la ciudad "Córdoba" bajo la región "Andalucía", España (una terapeuta la pidió y no estaba en el catálogo). No confundir con la
-- región/ciudad argentina del mismo nombre: acá el padre es Andalucía.
--
-- Idempotent and without fixed ids: the language and the levels are found by code, the region by its Spanish name inside España.
-- Idempotente y sin ids fijos: el idioma y los niveles se buscan por código, la región por su nombre en español dentro de España.
-- It stops with an error if the region is missing or ambiguous, instead of doing nothing silently. A city that already exists is skipped.
-- Se detiene con error si la región falta o es ambigua, en vez de no hacer nada en silencio. Una ciudad que ya existe se omite.
-- Catalog data only: no tables, policies or grants are touched. / Solo datos de catálogo: no se tocan tablas, políticas ni permisos.

do $$
declare
  v_es      integer := (select id from public.languages where code = 'es');
  v_region  integer;
  v_count   integer;
  v_city    integer;
begin
  select count(*), min(l.id) into v_count, v_region
    from public.locations l
    join public.location_levels ll on ll.id = l.level_id and ll.code = 'region'
    join public.location_translations t on t.location_id = l.id and t.language_id = v_es
    join public.location_translations pt on pt.location_id = l.parent_id and pt.language_id = v_es
   where t.name = 'Andalucía' and pt.name = 'España' and l.is_active;
  if v_count <> 1 then
    raise exception 'expected exactly 1 active region named Andalucía in España, found %', v_count;
  end if;

  if not exists (
    select 1 from public.locations c
    join public.location_translations ct on ct.location_id = c.id and ct.language_id = v_es
    where c.parent_id = v_region and ct.name = 'Córdoba'
  ) then
    insert into public.locations (level_id, parent_id, sort_order, is_active)
    select ll.id, v_region, 0, true from public.location_levels ll where ll.code = 'city'
    returning id into v_city;
    insert into public.location_translations (location_id, language_id, name) values (v_city, v_es, 'Córdoba');
  end if;
end $$;
