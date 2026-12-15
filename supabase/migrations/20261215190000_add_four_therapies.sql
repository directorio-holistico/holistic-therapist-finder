-- Catalog update, decision of the site owner of 15/12/2026: four therapies asked for by therapists, as one versioned migration. Three were
-- created first from /admin/terapias (Egyptian pendulums, Radionic tables, Tameana) and "Psychology" is added with the same flow; this file
-- makes sure a fresh database (CI, a new environment) has them too. Reference data only: NOT a security change (no new table, grant,
-- policy or function). Idempotent: a therapy whose code already exists is not inserted again and is NOT modified.
-- Actualización del catálogo, decisión del dueño del sitio del 15/12/2026: cuatro terapias pedidas por terapeutas, en una sola migración
-- versionada. Tres se crearon primero desde /admin/terapias (Péndulos egipcios, Mesas radiónicas, Tameana) y "Psicología" se agrega con el
-- mismo camino; este archivo asegura que una base nueva (CI, otro entorno) también las tenga. Solo datos de referencia: NO es un cambio
-- de seguridad (sin tablas, permisos, políticas ni funciones nuevas). Idempotente: una terapia cuyo código ya existe no se vuelve a
-- insertar y NO se modifica.
--
--  * "Psychology" (Psicología) is a regulated health profession. The site cannot verify licences by itself: the owner checks the licence
--    in the official register of the country BEFORE approving any profile that picks this therapy (decision of 15/12/2026). Where there is
--    no register the owner can check, the profile is not published. The catalog holds no licence numbers.
--    "Psychology" (Psicología) es una profesión de salud regulada. El sitio no puede verificar matrículas por sí solo: el dueño comprueba
--    la matrícula en el registro oficial del país ANTES de aprobar cualquier perfil que elija esta terapia (decisión del 15/12/2026).
--    Donde no haya un registro que el dueño pueda consultar, el perfil no se publica. El catálogo no guarda números de matrícula.
--  * No short_name: all names are under 40 characters. / Sin short_name: todos los nombres tienen menos de 40 caracteres.
--  * Active for everyone from the start; sort_order at the end of the catalog (current maximum + 10), like admin_add_therapy.
--    Activas para todos desde el inicio; sort_order al final del catálogo (máximo actual + 10), igual que admin_add_therapy.
--  * If another therapy already has the same Spanish name (unique, case-insensitive), the insert stops with an error.
--    Si otra terapia ya tiene el mismo nombre en español (único, sin importar mayúsculas), el alta se detiene con error.

do $$
declare
  es       smallint := (select id from public.languages where code = 'es');
  new_id   integer;
  item     record;
begin
  if es is null then
    raise exception 'language es not found';
  end if;

  for item in select * from (values
    ('egyptian_pendulums', 'Péndulos egipcios'),
    ('radionic_tables',    'Mesas radiónicas'),
    ('tameana',            'Tameana'),
    ('psychology',         'Psicología')
  ) as t(code, name)
  loop
    if not exists (select 1 from public.therapies where code = item.code) then
      insert into public.therapies (code, sort_order, is_active)
      values (item.code, (select (coalesce(max(sort_order), 0) + 10)::smallint from public.therapies), true)
      returning id into new_id;

      insert into public.therapy_translations (therapy_id, language_id, name)
      values (new_id, es, item.name);
    end if;
  end loop;
end
$$;
