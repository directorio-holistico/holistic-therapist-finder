-- Catalog update, decision of the site owner of 19/12/2026: one new therapy asked for by a therapist ("Sports coaching" / "Coaching deportivo"), as a versioned
-- migration. It is created first from /admin/terapias; this file makes sure a fresh database (CI, a new environment) has it too. Reference data only: NOT a
-- security change (no new table, grant, policy or function). Idempotent: a therapy whose code already exists is not inserted again and is NOT modified.
-- Actualización del catálogo, decisión del dueño del sitio del 19/12/2026: una terapia nueva pedida por una terapeuta ("Sports coaching" / "Coaching deportivo"),
-- como migración versionada. Se crea primero desde /admin/terapias; este archivo asegura que una base nueva (CI, otro entorno) también la tenga. Solo datos de
-- referencia: NO es un cambio de seguridad (sin tablas, permisos, políticas ni funciones nuevas). Idempotente: una terapia cuyo código ya existe no se vuelve a
-- insertar y NO se modifica.
--
--  * No short_name: the name is under 40 characters. / Sin short_name: el nombre tiene menos de 40 caracteres.
--  * Active for everyone from the start; sort_order at the end of the catalog (current maximum + 10), like admin_add_therapy.
--    Activa para todos desde el inicio; sort_order al final del catálogo (máximo actual + 10), igual que admin_add_therapy.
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
    ('sports_coaching', 'Coaching deportivo')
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
