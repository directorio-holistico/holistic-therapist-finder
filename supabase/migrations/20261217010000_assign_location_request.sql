-- Admin button "Assign city": links an open city request to a catalog city AND puts that city in the pending revision. SECURITY CHANGE: 1 callable admin function.
-- Botón "Asignar ciudad" del admin: vincula un pedido de ciudad abierto con una ciudad del catálogo Y pone esa ciudad en la revisión pendiente. CAMBIO DE SEGURIDAD: 1 función invocable por el admin.
--
-- Why a new function / Por qué una función nueva:
--  * resolve_location_request only closes the request. The city the therapist needs lives in profile_revisions.payload
--    ('location_id'), and an administrator cannot edit a payload (only the owner, only in draft). Until now this was done by hand in
--    the SQL editor (3 cases). / resolve_location_request solo cierra el pedido. La ciudad vive en profile_revisions.payload
--    ('location_id') y el admin no puede editar un payload (solo el dueño, solo en borrador). Hasta ahora se hacía a mano (3 casos).
--
-- Rules / Reglas:
--  * Administrator only (is_admin() inside). SECURITY DEFINER, fixed search_path. anon and service_role cannot execute it.
--    Solo administrador (is_admin() adentro). SECURITY DEFINER, search_path fijo. anon y service_role no la ejecutan.
--  * The request must be open; the city must be active, of city level and under the region the therapist chose (same rule as
--    resolve_location_request). / El pedido debe estar abierto; la ciudad activa, de nivel ciudad y bajo la región elegida.
--  * The profile must have a PENDING revision without a city: a draft is not touched (the therapist can still edit it) and a city
--    the therapist already chose is never overwritten. / El perfil debe tener una revisión PENDIENTE sin ciudad: un borrador no se
--    toca (el terapeuta aún lo edita) y una ciudad ya elegida nunca se pisa.
--  * Only the key 'location_id' of the payload changes; everything else stays as the therapist wrote it. Both changes (payload and
--    request) happen in ONE transaction: all or nothing. / Solo cambia la clave 'location_id'; el resto queda como lo escribió el
--    terapeuta. Los dos cambios ocurren en UNA transacción: todo o nada.
--  * Who and when stay in location_requests (resolved_by_person_id, resolved_at) and in the audit log (column names only).
--    No moderation_events row: that table records decisions (approved / rejected / suspended). / Quién y cuándo quedan en
--    location_requests y en la auditoría (solo nombres de columnas). Sin fila en moderation_events: esa tabla registra decisiones.
--  * resolve_location_request stays as it is (it can close a request that has no pending revision). / resolve_location_request no cambia.

create function public.assign_location_request(p_request_id bigint, p_location_id integer)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  person     uuid := public.current_person_id();
  req        public.location_requests%rowtype;
  rev        public.profile_revisions%rowtype;
  pending_id smallint;
begin
  if person is null or not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  select * into req from public.location_requests where id = p_request_id for update;
  if not found then
    raise exception 'request not found' using errcode = 'P0002';
  end if;
  if req.resolved_at is not null then
    raise exception 'the request is already resolved' using errcode = '55000';
  end if;
  if not exists (select 1 from public.locations l join public.location_levels ll on ll.id = l.level_id
                 where l.id = p_location_id and ll.code = 'city' and l.is_active and l.parent_id = req.region_id) then
    raise exception 'the city must be an active city under the requested region' using errcode = '22023';
  end if;

  select id into strict pending_id from public.revision_statuses where code = 'pending_review';
  select * into rev from public.profile_revisions
   where profile_id = req.profile_id and status_id = pending_id
   for update;
  if not found then
    raise exception 'the profile has no pending revision' using errcode = '55000';
  end if;
  if rev.payload ? 'location_id' and jsonb_typeof(rev.payload -> 'location_id') <> 'null' then
    raise exception 'the revision already has a city' using errcode = '55000';
  end if;

  update public.profile_revisions
     set payload = jsonb_set(payload, '{location_id}', to_jsonb(p_location_id), true)
   where id = rev.id;
  update public.location_requests
     set resolved_at = now(), resolved_location_id = p_location_id, resolved_by_person_id = person
   where id = p_request_id;
end
$$;
revoke execute on function public.assign_location_request(bigint, integer) from public, anon, service_role;
grant execute on function public.assign_location_request(bigint, integer) to authenticated;
