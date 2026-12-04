-- A published profile needs AT LEAST ONE contact (any type), no longer a phone. SECURITY CHANGE: it changes triggers on profile data.
-- Un perfil publicado necesita AL MENOS UN contacto (de cualquier tipo), ya no un teléfono. CAMBIO DE SEGURIDAD: cambia triggers sobre datos de perfil.
--
-- Owner request (04/12/2026) / Pedido del titular (04/12/2026): many therapists work only through Instagram and could not send the profile
-- because the phone was mandatory. The administrator can always write to the account e-mail, so the profile only needs one way for patients.
-- Muchas terapeutas atienden solo por Instagram y no podían enviar el perfil porque el teléfono era obligatorio. El administrador siempre
-- puede escribir al mail de la cuenta, así que el perfil solo necesita una vía para los pacientes.
--
--  1. therapist_profiles_guard: publishing needs at least one contact (was: a phone). / publicar exige al menos un contacto (antes: un teléfono).
--  2. profile_contacts_guard: deleting the phone of a published profile is allowed (the old per-row rule is removed).
--     borrar el teléfono de un perfil publicado se permite (se quita la regla anterior, fila por fila).
--  3. profile_contacts_min_check (new, DEFERRED constraint trigger): at the end of the transaction a published profile that has no contact
--     left is rejected. Deferred so the approval can replace all the contacts in one go. If the profile is being deleted (cascade) it is allowed.
--     (nuevo, trigger de restricción DIFERIDO): al final de la transacción se rechaza un perfil publicado que se quedó sin contactos. Diferido
--     para que la aprobación pueda reemplazar todos los contactos de una vez. Si se borra el perfil entero (cascada) se permite.
--  4. contact_types.is_required of the phone becomes false (no single type is required any more). / is_required del teléfono pasa a false.
--
-- No grants change. The reveal function already handles a profile without private contacts. / No cambia ningún permiso. La función de
-- revelado ya contempla un perfil sin contactos privados.

-- ============================================================================
-- 1. Publishing needs at least one contact / Publicar exige al menos un contacto
-- ============================================================================
create or replace function public.therapist_profiles_guard()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  status_code text;
  level_code  text;
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      raise exception 'profiles are created by the server, not by API roles' using errcode = '42501';
    end if;
    if new.person_id is distinct from old.person_id
       or new.status_id is distinct from old.status_id
       or new.approved_at is distinct from old.approved_at
       or new.status_reason is distinct from old.status_reason
       or new.is_pinned is distinct from old.is_pinned
       or new.rates_confirmed_at is distinct from old.rates_confirmed_at then
      raise exception 'privilege fields cannot be changed by API roles' using errcode = '42501';
    end if;
  end if;
  -- a new profile starts with the person name as its public name / un perfil nuevo empieza con el nombre de la persona
  if tg_op = 'INSERT' and new.display_name is null then
    select btrim(left(p.full_name, 80)) into new.display_name from public.people p where p.id = new.person_id and p.erased_at is null;
  end if;
  if new.location_id is not null then
    select ll.code into level_code
      from public.locations l join public.location_levels ll on ll.id = l.level_id
      where l.id = new.location_id;
    if level_code is distinct from 'city' then
      raise exception 'the base location of a profile must be a city' using errcode = '23514';
    end if;
  end if;

  select code into status_code from public.profile_statuses where id = new.status_id;
  if status_code = 'published' then
    if new.approved_at is null or new.location_id is null then
      raise exception 'a published profile needs approved_at and a location' using errcode = '23514';
    end if;
    if new.display_name is null then
      raise exception 'a published profile needs a display name' using errcode = '23514';
    end if;
    -- at least ONE contact of any type (phone, e-mail, website or a social network) / al menos UN contacto de cualquier tipo
    if not exists (select 1 from public.profile_contacts pc where pc.profile_id = new.id) then
      raise exception 'a published profile needs at least one contact' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;

-- ============================================================================
-- 2. Deleting a phone is allowed; the minimum is checked at the end of the transaction / Borrar el teléfono se permite; el mínimo se controla al final
-- ============================================================================
create or replace function public.profile_contacts_guard()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  type_code text;
begin
  if tg_op = 'DELETE' then
    -- The "a published profile keeps at least one contact" rule is checked at the end of the transaction by profile_contacts_min_check,
    -- so a profile can swap its contacts in one go. / La regla "un perfil publicado conserva al menos un contacto" la controla al final de
    -- la transacción profile_contacts_min_check, así un perfil puede cambiar sus contactos de una vez.
    return old;
  end if;

  select code into strict type_code from public.contact_types where id = new.contact_type_id;
  if new.accepts_whatsapp and type_code <> 'phone' then
    raise exception 'accepts_whatsapp only applies to the phone' using errcode = '23514';
  end if;
  if type_code = 'phone' then
    if new.value !~ '^\+?[0-9 ()-]+$' or length(regexp_replace(new.value, '[^0-9]', '', 'g')) not between 6 and 15 then
      raise exception 'invalid phone' using errcode = '23514';
    end if;
  elsif type_code = 'email' then
    if new.value <> lower(new.value) or new.value !~ '^[^@ ]+@[^@ ]+\.[^@ ]+$' then
      raise exception 'invalid email (lower case, name@domain.tld)' using errcode = '23514';
    end if;
  elsif type_code = 'instagram' then
    -- the handle only: no @, no link, lower case (letters, digits, dot, underscore; up to 30)
    -- solo el usuario: sin @, sin enlace, en minúsculas (letras, números, punto, guion bajo; hasta 30)
    if new.value !~ '^[a-z0-9._]{1,30}$' then
      raise exception 'invalid instagram (the user name only: lower case letters, digits, dot and underscore, up to 30)' using errcode = '23514';
    end if;
  elsif type_code = 'facebook' then
    -- https link on facebook.com / fb.com (optionally www. or m.), with a path; nothing else
    -- enlace https a facebook.com / fb.com (con www. o m. opcional), con una ruta; nada más
    if new.value !~ '^https://(www\.|m\.)?(facebook\.com|fb\.com)/[^ ]+$' then
      raise exception 'invalid facebook (https link to facebook.com)' using errcode = '23514';
    end if;
  elsif type_code = 'tiktok' then
    -- profile link only: tiktok.com/@user (2 to 24 letters, digits, dot, underscore)
    -- solo enlace de perfil: tiktok.com/@usuario (2 a 24 letras, números, punto, guion bajo)
    if new.value !~ '^https://(www\.)?tiktok\.com/@[A-Za-z0-9._]{2,24}/?$' then
      raise exception 'invalid tiktok (profile link: https://www.tiktok.com/@user)' using errcode = '23514';
    end if;
  elsif type_code = 'youtube' then
    -- channel link only: /@handle, /channel/UC…, /c/name or /user/name (no videos, no short links)
    -- solo enlace de canal: /@canal, /channel/UC…, /c/nombre o /user/nombre (sin videos ni enlaces cortos)
    if new.value !~ '^https://(www\.|m\.)?youtube\.com/(@[A-Za-z0-9._-]{3,30}|channel/UC[A-Za-z0-9_-]{22}|c/[A-Za-z0-9._-]+|user/[A-Za-z0-9._-]+)/?$' then
      raise exception 'invalid youtube (channel link: https://www.youtube.com/@channel)' using errcode = '23514';
    end if;
  elsif type_code = 'website' then
    if new.value !~ '^https?://[^ ]+$' then
      raise exception 'invalid website (must start with http:// or https://)' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;

create function public.profile_contacts_min_check()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  profile_status text;
begin
  select ps.code into profile_status
    from public.therapist_profiles tp join public.profile_statuses ps on ps.id = tp.status_id
    where tp.id = old.profile_id;
  -- profile_status is null while the profile itself is being deleted (cascade): that is allowed
  -- profile_status es nulo mientras se borra el perfil entero (cascada): eso se permite
  if profile_status = 'published'
     and not exists (select 1 from public.profile_contacts pc where pc.profile_id = old.profile_id) then
    raise exception 'a published profile needs at least one contact' using errcode = '23514';
  end if;
  return null;
end
$$;
revoke execute on function public.profile_contacts_min_check() from public, anon, authenticated, service_role;

create constraint trigger profile_contacts_min_check
  after delete on public.profile_contacts
  deferrable initially deferred
  for each row execute function public.profile_contacts_min_check();

update public.contact_types set is_required = false where code = 'phone';

comment on table public.profile_contacts is
  'Contacts of a profile: phone, e-mail, website and social networks; a published profile needs at least one; stored as text / Contactos de un perfil: teléfono, mail, web y redes; un perfil publicado necesita al menos uno; guardados como texto.';
