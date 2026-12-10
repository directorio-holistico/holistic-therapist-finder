-- Catalog update, decision of the site owner of 10/12/2026: add the therapy "TRE®" as a versioned migration (created here first, NOT
-- from /admin/terapias). Reference data only: NOT a security change (no new table, grant, policy or function). Idempotent: a therapy
-- whose code already exists is not inserted again and is NOT modified.
-- Actualización del catálogo, decisión del dueño del sitio del 10/12/2026: agregar la terapia "TRE®" como migración versionada
-- (se crea acá primero, NO desde /admin/terapias). Solo datos de referencia: NO es un cambio de seguridad (sin tablas, permisos,
-- políticas ni funciones nuevas). Idempotente: una terapia cuyo código ya existe no se vuelve a insertar y NO se modifica.
--
--  * Name = the official name of the technique (a proper name, not a claim). The catalog holds no descriptions: what each
--    therapist writes about it is reviewed in their profile as always.
--    Nombre = el nombre oficial de la técnica (un nombre propio, no una promesa). El catálogo no guarda descripciones: lo que cada
--    terapeuta escriba se revisa en su perfil como siempre.
--  * short_name "TRE®" for cards (the full name is over 40 characters). / short_name "TRE®" para las tarjetas (el nombre completo
--    pasa de 40 caracteres).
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

  if not exists (select 1 from public.therapies where code = 'tre') then
    insert into public.therapies (code, sort_order, is_active)
    values ('tre', (select (coalesce(max(sort_order), 0) + 10)::smallint from public.therapies), true)
    returning id into new_id;

    insert into public.therapy_translations (therapy_id, language_id, name, short_name)
    values (new_id, es, 'TRE® - Tension & Trauma Releasing Exercises', 'TRE®');
  end if;
end
$$;
