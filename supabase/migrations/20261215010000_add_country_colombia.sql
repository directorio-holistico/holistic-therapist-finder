-- Country Colombia: the currency COP, the country, its 32 departments plus Bogota D.C. (stored as regions) and 52 main cities (catalog data only; no table, permission, policy or function is created or changed).
-- Owner asked for Colombia on 15/12/2026 (a therapist asked to join); the flag file (public/flags/co.svg) and its code in FLAG_CODES go in the same commit. The currency COP is added because it did not exist in the catalog; it also becomes available in the prices form.
-- COP uses 2 minor units as in ISO 4217 (the same rule as the other currencies of the catalog).
-- Idempotent and without fixed ids: language, levels and currency are found by code; a department or city is skipped when its parent already has one with the same Spanish name. It stops with an error if the language or a level is missing, instead of loading half.
-- The list of cities is short and written by hand on purpose (no bulk load). A city that is missing can still be requested by the therapist and added by hand, as before.
-- País Colombia: la moneda COP, el país, sus 32 departamentos más Bogotá D.C. (guardados como regiones) y 52 ciudades principales (solo datos de catálogo; no se crea ni cambia ninguna tabla, permiso, política ni función).
-- El titular pidió Colombia el 15/12/2026 (una terapeuta pidió sumarse); el archivo de la bandera (public/flags/co.svg) y su código en FLAG_CODES van en el mismo commit. Se agrega la moneda COP porque no existía en el catálogo; también pasa a estar disponible en el formulario de precios.
-- COP usa 2 decimales como en ISO 4217 (misma regla que las demás monedas del catálogo). Idempotente y sin ids fijos: idioma, niveles y moneda se buscan por código; un departamento o ciudad se saltea si su padre ya tiene otro con el mismo nombre en español.
-- Se detiene con error si falta el idioma o un nivel, en vez de cargar a medias. La lista de ciudades es corta y escrita a mano a propósito (sin carga masiva). Una ciudad que falte se puede pedir igual y cargar a mano, como hasta ahora.

insert into public.currencies (code, minor_units, sort_order)
select 'COP', 2, 7
where not exists (select 1 from public.currencies where code = 'COP');

do $$
declare
  v_es        smallint := (select id from public.languages where code = 'es');
  v_lv_ctry   smallint := (select id from public.location_levels where code = 'country');
  v_lv_region smallint := (select id from public.location_levels where code = 'region');
  v_lv_city   smallint := (select id from public.location_levels where code = 'city');
  v_cop       smallint := (select id from public.currencies where code = 'COP');
  v_country   integer;
  v_region    integer;
  v_exists    integer;
  v_id        integer;
  v_r         record;
  v_c         text;
  v_n         smallint := 0;
begin
  if v_es is null or v_lv_ctry is null or v_lv_region is null or v_lv_city is null or v_cop is null then
    raise exception 'missing language, location level or COP currency';
  end if;

  select id into v_country from public.locations where iso_code = 'CO';
  if v_country is null then
    insert into public.locations (level_id, iso_code, default_currency_id) values (v_lv_ctry, 'CO', v_cop) returning id into v_country;
    insert into public.location_translations (location_id, language_id, name) values (v_country, v_es, 'Colombia');
  end if;

  for v_r in select * from (values
    ('Amazonas', array['Leticia']),
    ('Antioquia', array['Medellín', 'Bello', 'Envigado', 'Itagüí', 'Rionegro']),
    ('Arauca', array['Arauca']),
    ('Atlántico', array['Barranquilla', 'Soledad']),
    ('Bogotá D.C.', array['Bogotá']),
    ('Bolívar', array['Cartagena']),
    ('Boyacá', array['Tunja', 'Duitama', 'Sogamoso', 'Villa de Leyva']),
    ('Caldas', array['Manizales']),
    ('Caquetá', array['Florencia']),
    ('Casanare', array['Yopal']),
    ('Cauca', array['Popayán']),
    ('Cesar', array['Valledupar']),
    ('Chocó', array['Quibdó']),
    ('Córdoba', array['Montería']),
    ('Cundinamarca', array['Soacha', 'Zipaquirá', 'Chía', 'Girardot', 'Fusagasugá']),
    ('Guainía', array['Inírida']),
    ('Guaviare', array['San José del Guaviare']),
    ('Huila', array['Neiva']),
    ('La Guajira', array['Riohacha']),
    ('Magdalena', array['Santa Marta']),
    ('Meta', array['Villavicencio']),
    ('Nariño', array['Pasto']),
    ('Norte de Santander', array['Cúcuta']),
    ('Putumayo', array['Mocoa']),
    ('Quindío', array['Armenia', 'Salento']),
    ('Risaralda', array['Pereira', 'Dosquebradas']),
    ('San Andrés y Providencia', array['San Andrés']),
    ('Santander', array['Bucaramanga', 'Floridablanca', 'Barrancabermeja']),
    ('Sucre', array['Sincelejo']),
    ('Tolima', array['Ibagué']),
    ('Valle del Cauca', array['Cali', 'Palmira', 'Buenaventura', 'Tuluá']),
    ('Vaupés', array['Mitú']),
    ('Vichada', array['Puerto Carreño'])
  ) as t(region, cities)
  loop
    v_n := v_n + 1;
    select l.id into v_region
      from public.locations l
      join public.location_translations t on t.location_id = l.id and t.language_id = v_es
     where l.parent_id = v_country and l.level_id = v_lv_region and t.name = v_r.region;
    if v_region is null then
      insert into public.locations (level_id, parent_id, sort_order) values (v_lv_region, v_country, v_n) returning id into v_region;
      insert into public.location_translations (location_id, language_id, name) values (v_region, v_es, v_r.region);
    end if;

    foreach v_c in array v_r.cities loop
      select c.id into v_exists
        from public.locations c
        join public.location_translations ct on ct.location_id = c.id and ct.language_id = v_es
       where c.parent_id = v_region and c.level_id = v_lv_city and ct.name = v_c;
      if v_exists is null then
        insert into public.locations (level_id, parent_id, sort_order) values (v_lv_city, v_region, 0) returning id into v_id;
        insert into public.location_translations (location_id, language_id, name) values (v_id, v_es, v_c);
      end if;
    end loop;
  end loop;
end $$;
