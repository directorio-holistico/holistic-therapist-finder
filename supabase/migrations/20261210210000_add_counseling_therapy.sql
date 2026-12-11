-- Catalog update, decision of the site owner of 10/12/2026: add the therapy "Counseling" as a versioned migration (created here
-- first, NOT from /admin/terapias). Reference data only: NOT a security change (no new table, grant, policy or function).
-- Idempotent: a therapy whose code already exists is not inserted again and is NOT modified.
-- Actualización del catálogo, decisión del dueño del sitio del 10/12/2026: agregar la terapia "Counseling" como migración
-- versionada (se crea acá primero, NO desde /admin/terapias). Solo datos de referencia: NO es un cambio de seguridad (sin tablas,
-- permisos, políticas ni funciones nuevas). Idempotente: una terapia cuyo código ya existe no se vuelve a insertar y NO se modifica.
--
--  * Name = "Counseling" (the English name of the discipline, as chosen by the owner). The catalog holds no descriptions and no
--    professional titles: what each person writes about their role ("Counselor", etc.) is reviewed in their profile as always,
--    and must not present them as a licensed psychologist.
--    Nombre = "Counseling" (el nombre en inglés de la disciplina, elegido por el dueño). El catálogo no guarda descripciones ni
--    títulos profesionales: lo que cada persona escriba sobre su rol ("Counselor", etc.) se revisa en su perfil como siempre, y no
--    debe presentarla como psicóloga matriculada.
--  * No short_name: the name is under 40 characters. / Sin short_name: el nombre tiene menos de 40 caracteres.
--  * Active for everyone from the start; sort_order at the end of the catalog (current maximum + 10), like admin_add_therapy.
--    Activa para todos desde el inicio; sort_order al final del catálogo (máximo actual + 10), igual que admin_add_therapy.
--  * If another therapy already has the same Spanish name (unique, case-insensitive), the insert stops with an error.
--    Si otra terapia ya tiene el mismo nombre en español (único, sin importar mayúsculas), el alta se detiene con error.

do $$
declare
  es       smallint := (select id from public.languages where code = 'es');
  new_id   integer;
begin
  if es is null then
    raise exception 'language es not found';
  end if;

  if not exists (select 1 from public.therapies where code = 'counseling') then
    insert into public.therapies (code, sort_order, is_active)
    values ('counseling', (select (coalesce(max(sort_order), 0) + 10)::smallint from public.therapies), true)
    returning id into new_id;

    insert into public.therapy_translations (therapy_id, language_id, name)
    values (new_id, es, 'Counseling');
  end if;
end
$$;
