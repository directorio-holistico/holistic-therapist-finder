-- Search by profile name. A NEW function; search_profiles is not touched. SECURITY CHANGE: 1 public function (anon only).
-- Búsqueda por nombre de perfil. Función NUEVA; search_profiles no se toca. CAMBIO DE SEGURIDAD: 1 función pública (solo anon).
--
-- Rules / Reglas:
--   * Name of 2 to 80 characters (after trimming), up to 5 words; every word must appear in the display name, in any order.
--     Nombre de 2 a 80 caracteres (sin espacios de los bordes), hasta 5 palabras; cada palabra debe aparecer en el nombre, en cualquier orden.
--   * Case and accents are ignored ("lucia" finds "Lucía"). No wildcards: strpos is used, not LIKE.
--     Se ignoran mayúsculas y tildes ("lucia" encuentra "Lucía"). Sin comodines: se usa strpos, no LIKE.
--   * Reads ONLY public_profile_cards (published profiles). SECURITY INVOKER, anon only. Nothing is stored.
--     Lee SOLO public_profile_cards (perfiles publicados). SECURITY INVOKER, solo anon. No se guarda nada.
--   * Same result columns as search_profiles; all rows are group 1. Limit 1-50, offset 0-10000.
--     Mismas columnas de resultado que search_profiles; todas las filas son grupo 1. Límite 1-50, desplazamiento 0-10000.
--   * No table, column, view, policy or data changes. Revert: drop function public.search_profiles_by_name(text, integer, integer);
--     Sin cambios de tablas, columnas, vistas, políticas ni datos. Revertir: drop function public.search_profiles_by_name(text, integer, integer);

create function public.search_profiles_by_name(
  p_name   text,
  p_limit  integer default 20,
  p_offset integer default 0)
returns table (
  result_group smallint, total_count bigint,
  profile_id uuid, display_name text, photo_path text, headline text, zone text, approved_at timestamptz,
  city_id integer, city_name text, region_id integer, region_name text, country_id integer, country_name text, country_iso text,
  therapy_ids integer[], therapy_names text[], service_modes text[], session_formats text[], languages text[], rates_from jsonb,
  rates_confirmed_at timestamptz, rates_current boolean, is_pinned boolean, therapy_short_names text[])
language plpgsql
stable
security invoker
set search_path = pg_catalog, public
as $$
#variable_conflict use_column
declare
  q      text;
  tokens text[];
begin
  if p_limit is null or p_limit not between 1 and 50 then
    raise exception 'limit must be between 1 and 50' using errcode = '22023';
  end if;
  if p_offset is null or p_offset not between 0 and 10000 then
    raise exception 'offset must be between 0 and 10000' using errcode = '22023';
  end if;
  -- no accents, no case, single spaces / sin tildes, sin mayúsculas, espacios simples
  q := regexp_replace(
         lower(translate(btrim(coalesce(p_name, '')),
           'áàâäãéèêëíìîïóòôöõúùûüñçÁÀÂÄÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÑÇ',
           'aaaaaeeeeiiiiooooouuuuncAAAAAEEEEIIIIOOOOOUUUUNC')),
         '\s+', ' ', 'g');
  if char_length(q) not between 2 and 80 then
    raise exception 'name must have between 2 and 80 characters' using errcode = '22023';
  end if;
  tokens := (string_to_array(q, ' '))[1:5];

  return query
  with named as (
    select c.*,
           lower(translate(c.display_name,
             'áàâäãéèêëíìîïóòôöõúùûüñçÁÀÂÄÃÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÑÇ',
             'aaaaaeeeeiiiiooooouuuuncAAAAAEEEEIIIIOOOOOUUUUNC')) as norm_name
    from public.public_profile_cards c
  )
  select 1::smallint, count(*) over (),
         n.profile_id, n.display_name, n.photo_path, n.headline, n.zone, n.approved_at,
         n.city_id, n.city_name, n.region_id, n.region_name, n.country_id, n.country_name, n.country_iso,
         n.therapy_ids, n.therapy_names, n.service_modes, n.session_formats, n.languages, n.rates_from,
         n.rates_confirmed_at, n.rates_current, n.is_pinned, n.therapy_short_names
  from named n
  where not exists (select 1 from unnest(tokens) as t(word) where strpos(n.norm_name, t.word) = 0)
  order by (strpos(n.norm_name, q) = 1) desc, n.is_pinned desc, n.approved_at, n.profile_id
  limit p_limit offset p_offset;
end
$$;

revoke execute on function public.search_profiles_by_name(text, integer, integer) from public, authenticated, service_role;
grant execute on function public.search_profiles_by_name(text, integer, integer) to anon;
