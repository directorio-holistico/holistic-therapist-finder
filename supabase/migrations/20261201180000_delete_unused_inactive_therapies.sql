-- Permanently deletes four therapies that were hidden and never used: therapeutic_touch, naturopathy, dietotherapy, dietary_supplements.
-- Owner decision 01/12/2026. Catalog data only: no tables, policies or grants are touched (not a security change).
-- Idempotent: found by code, not by id. It stops with an error if any of them is in use (profiles, unmet searches), instead of failing halfway.
-- Translations go away on their own (on delete cascade). NOT reversible except by re-inserting the rows by hand.
-- Borra definitivamente cuatro terapias que estaban ocultas y sin uso: toque terapéutico, naturopatía, dietoterapia y suplementos dietéticos.
-- Decisión del titular (01/12/2026). Solo datos de catálogo: no se tocan tablas, políticas ni permisos (no es un cambio de seguridad).
-- Idempotente: busca por código, no por id. Se detiene con error si alguna está en uso (perfiles, búsquedas sin resultado).
-- Las traducciones se borran solas (on delete cascade). NO es reversible, salvo volviendo a insertar las filas a mano.

do $$
declare
  v_codes constant text[] := array['therapeutic_touch', 'naturopathy', 'dietotherapy', 'dietary_supplements'];
  v_ids   integer[];
  deleted integer;
begin
  select coalesce(array_agg(id), '{}') into v_ids from public.therapies where code = any (v_codes);

  if exists (select 1 from public.profile_therapies where therapy_id = any (v_ids)) then
    raise exception 'a therapy to delete is used by a profile / una terapia a borrar está en un perfil';
  end if;
  if exists (select 1 from public.unmet_searches where therapy_id = any (v_ids)) then
    raise exception 'a therapy to delete has unmet searches / una terapia a borrar tiene búsquedas sin resultado';
  end if;
  if exists (
    select 1 from public.profile_revisions r,
      jsonb_array_elements(case when jsonb_typeof(r.payload -> 'therapies') = 'array' then r.payload -> 'therapies' else '[]'::jsonb end) e
    where (e ->> 'therapy_id')::text = any (select unnest(v_ids)::text)
  ) then
    raise exception 'a therapy to delete is inside a revision / una terapia a borrar está en una revisión';
  end if;

  delete from public.therapies where id = any (v_ids) and not is_active;
  get diagnostics deleted = row_count;
  if deleted <> coalesce(array_length(v_ids, 1), 0) then
    raise exception 'expected to delete % therapies (all inactive), deleted % / se esperaba borrar % terapias (todas inactivas), se borraron %',
      coalesce(array_length(v_ids, 1), 0), deleted, coalesce(array_length(v_ids, 1), 0), deleted;
  end if;
end
$$;
