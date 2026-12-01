// Next steps offered when a search returns nothing: widen the place, include every mode, or drop the therapy. At most two, most useful first.
// Pasos que se ofrecen cuando una búsqueda no devuelve nada: ampliar el lugar, incluir todas las modalidades o soltar la terapia. Máximo dos, el más útil primero.

import { buildSearchHref, type SearchQuery } from "@/lib/search-query";

export type EmptyAction = { label: string; href: string };

export function emptySearchActions(query: SearchQuery): EmptyAction[] {
  const actions: EmptyAction[] = [];
  if (query.cityId !== null) {
    actions.push({ label: "Ver toda la región", href: buildSearchHref({ ...query, cityId: null }, 1) });
  } else if (query.regionId !== null) {
    actions.push({ label: "Ver todo el país", href: buildSearchHref({ ...query, regionId: null, cityId: null }, 1) });
  } else if (query.countryId !== null) {
    actions.push({ label: "Ver todos los países", href: buildSearchHref({ ...query, countryId: null, regionId: null, cityId: null }, 1) });
  }
  if (query.serviceMode !== null) {
    actions.push({ label: "Incluir todas las modalidades", href: buildSearchHref({ ...query, serviceMode: null }, 1) });
  }
  if (query.therapyId !== null) {
    actions.push({ label: "Ver otras terapias", href: buildSearchHref({ ...query, therapyId: null }, 1) });
  }
  if (actions.length === 0) return [{ label: "Ver todos los terapeutas", href: "/buscar" }];
  return actions.slice(0, 2);
}
