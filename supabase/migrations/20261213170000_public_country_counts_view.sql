-- Number of published therapists per country, for the search page (flag + number next to the total).
-- SECURITY CHANGE: 1 new view and 1 grant (SELECT only) to anon and authenticated. No table, no function, no new column.
-- Cantidad de terapeutas publicados por país, para la página de búsqueda (bandera + número junto al total).
-- CAMBIO DE SEGURIDAD: 1 vista nueva y 1 permiso (solo SELECT) para anon y authenticated. Sin tablas, sin funciones, sin columnas nuevas.
--
--  * It reads public_profile_cards (itself security_invoker and limited to published profiles), so it opens no new way to see a
--    profile: only a number per country comes out. No name, no profile id, no contact data.
--    Lee public_profile_cards (que ya es security_invoker y solo muestra perfiles publicados): no abre un camino nuevo para ver un
--    perfil, solo sale un número por país. Ni nombre, ni id de perfil, ni datos de contacto.
--  * Fixed total per country (owner decision, 13/12/2026): it does NOT follow the therapy or mode filters of the search.
--    Total fijo por país (decisión del titular, 13/12/2026): NO sigue los filtros de terapia ni de modo de la búsqueda.
--  * A country with no published profile does not appear; a profile without a country is not counted.
--    Un país sin perfiles publicados no aparece; un perfil sin país no se cuenta.
--  * security_invoker: the visitor's own permissions apply. A logged-in therapist would count only their own profile, so the
--    public pages read it as anon (like the rest of the public views).
--    security_invoker: valen los permisos del propio visitante. Un terapeuta con sesión contaría solo su perfil, por eso las
--    páginas públicas la leen como anon (igual que las demás vistas públicas).

create view public.public_country_counts with (security_invoker = true) as
select
  c.country_id,
  c.country_name,
  c.country_iso,
  count(*)::integer as therapist_count
from public.public_profile_cards c
where c.country_id is not null
group by c.country_id, c.country_name, c.country_iso;

comment on view public.public_country_counts is
  'Published therapists per country (fixed total, no filters). Numbers only / Terapeutas publicados por país (total fijo, sin filtros). Solo números.';

grant select on public.public_country_counts to anon, authenticated;
