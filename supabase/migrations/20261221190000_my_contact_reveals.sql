-- The therapist reads the contact-reveal counter of THEIR OWN profile. A NEW function; no table, column, view or policy changes.
-- SECURITY CHANGE: 1 function for logged-in users (authenticated only).
-- El terapeuta lee el contador de contactos vistos de SU PROPIO perfil. Función NUEVA; sin cambios de tablas, columnas, vistas ni políticas.
-- CAMBIO DE SEGURIDAD: 1 función para usuarios con sesión (solo authenticated).
--
-- Rules / Reglas:
--   * No argument: the profile is the one of the logged-in person (current_person_id()), never one given by the caller.
--     Sin argumentos: el perfil es el de la persona ingresada (current_person_id()), nunca uno que pase quien llama.
--   * last_30_days = reveals of the last 30 UTC days, today included. total = everything still kept (retention applies). since = oldest kept day.
--     last_30_days = contactos vistos en los últimos 30 días UTC, hoy incluido. total = todo lo que se conserva (rige la retención). since = día más antiguo guardado.
--   * A person with no profile, or a profile with no reveals, gets zeros and a null date.
--     Una persona sin perfil, o un perfil sin contactos vistos, recibe ceros y fecha vacía.
--   * Only counts: nothing about who looked or when within the day. Revert: drop function public.my_contact_reveals();
--     Solo cantidades: nada de quién miró. Revertir: drop function public.my_contact_reveals();

create function public.my_contact_reveals()
returns table (last_30_days bigint, total bigint, since date)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  actor uuid := public.current_person_id();
  pid   uuid;
begin
  if actor is null then
    raise exception 'sign in as a therapist first' using errcode = '42501';
  end if;
  select tp.id into pid from public.therapist_profiles tp where tp.person_id = actor;
  if pid is null then
    return query select 0::bigint, 0::bigint, null::date;
    return;
  end if;
  return query
    select coalesce(sum(r.reveals_count) filter (where r.day >= (now() at time zone 'UTC')::date - 29), 0)::bigint,
           coalesce(sum(r.reveals_count), 0)::bigint,
           min(r.day)
    from public.contact_reveals r
    where r.profile_id = pid;
end
$$;

revoke execute on function public.my_contact_reveals() from public, anon, service_role;
grant execute on function public.my_contact_reveals() to authenticated;
