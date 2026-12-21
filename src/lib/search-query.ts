// Reads the search form from the URL. Anything invalid is ignored (never an error page): the URL is user input.
// Lee el formulario de búsqueda desde la URL. Lo inválido se ignora (nunca una página de error): la URL es entrada del usuario.

import { z } from "zod";

export const PAGE_SIZE = 20;
// The database accepts offsets up to 10,000. / La base acepta desplazamientos hasta 10.000.
export const MAX_PAGE = 10000 / PAGE_SIZE;

export type ServiceModeCode = "in_person" | "remote";

export type SearchQuery = {
  therapyId: number | null;
  countryId: number | null;
  regionId: number | null;
  cityId: number | null;
  serviceMode: ServiceModeCode | null;
  page: number;
  // "list" = compact rows; absent = cards (the default). Not a filter: it never changes who is found.
  // "list" = filas compactas; ausente = tarjetas (lo normal). No es un filtro: nunca cambia a quién se encuentra.
  view?: "list";
  // Name typed in the "Buscar por nombre" box (2-80 characters, single spaces). When present, the page searches by name and ignores the filters.
  // Nombre escrito en "Buscar por nombre" (2-80 caracteres, espacios simples). Si está, la página busca por nombre e ignora los filtros.
  name?: string;
};

type RawParams = Record<string, string | string[] | undefined>;

const idSchema = z.coerce.number().int().positive().max(2147483647);
const modeSchema = z.enum(["in_person", "remote"]);
const pageSchema = z.coerce.number().int().min(1).max(MAX_PAGE);
// Same limits as the database function search_profiles_by_name: 2 to 80 characters after trimming and collapsing spaces.
// Los mismos límites que la función de base search_profiles_by_name: 2 a 80 caracteres sin espacios de más.
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 80;
const nameSchema = z
  .string()
  .transform((text) => text.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH));

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function optionalId(value: string | string[] | undefined): number | null {
  const text = first(value)?.trim();
  if (!text) return null;
  const parsed = idSchema.safeParse(text);
  return parsed.success ? parsed.data : null;
}

// The form has one checkbox per mode, both checked by default. Both checked (or none, or only invalid values) means "no filter";
// exactly one valid mode means that mode.
// El formulario tiene una casilla por modo, las dos tildadas por defecto. Las dos (o ninguna, o solo valores inválidos) significan
// "sin filtro"; exactamente un modo válido significa ese modo.
function modeOf(value: string | string[] | undefined): ServiceModeCode | null {
  const values = Array.isArray(value) ? value.slice(0, 10) : [value];
  const found = new Set<ServiceModeCode>();
  for (const item of values) {
    const parsed = modeSchema.safeParse(item?.trim());
    if (parsed.success) found.add(parsed.data);
  }
  return found.size === 1 ? ([...found][0] ?? null) : null;
}

export function parseSearchQuery(raw: RawParams): SearchQuery {
  const page = pageSchema.safeParse(first(raw.page)?.trim());
  const name = nameSchema.safeParse(first(raw.q) ?? "");
  return {
    therapyId: optionalId(raw.therapy),
    countryId: optionalId(raw.country),
    regionId: optionalId(raw.region),
    cityId: optionalId(raw.city),
    serviceMode: modeOf(raw.mode),
    page: page.success ? page.data : 1,
    ...(first(raw.vista)?.trim() === "lista" ? { view: "list" as const } : {}),
    ...(name.success ? { name: name.data } : {}),
  };
}

// The most specific place chosen (city, else region, else country). / El lugar más específico elegido (ciudad, si no región, si no país).
export function locationIdOf(query: SearchQuery): number | null {
  return query.cityId ?? query.regionId ?? query.countryId;
}

// The filters of a search as address parameters (no page, no view). / Los filtros de una búsqueda como parámetros de la dirección (sin página ni vista).
function filterParams(query: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.name) params.set("q", query.name);
  if (query.therapyId !== null) params.set("therapy", String(query.therapyId));
  if (query.countryId !== null) params.set("country", String(query.countryId));
  if (query.regionId !== null) params.set("region", String(query.regionId));
  if (query.cityId !== null) params.set("city", String(query.cityId));
  if (query.serviceMode !== null) params.set("mode", query.serviceMode);
  return params;
}

function hrefOf(params: URLSearchParams): string {
  const text = params.toString();
  return text ? `/buscar?${text}` : "/buscar";
}

export function buildSearchHref(query: SearchQuery, page: number): string {
  const params = filterParams(query);
  if (query.view === "list") params.set("vista", "lista");
  if (page > 1) params.set("page", String(page));
  return hrefOf(params);
}

// The same search shown as a list (true) or as cards (false). / La misma búsqueda vista como lista (true) o como tarjetas (false).
export function withView(query: SearchQuery, list: boolean): SearchQuery {
  const { view, ...rest } = query;
  void view;
  return list ? { ...rest, view: "list" } : rest;
}

// Address for the form values when a filter changes (the form updates the search by itself). Empty values are dropped, the page
// restarts, and changing a place level clears the levels below it (a new country has other regions, a new region other cities).
// Dirección a partir de los valores del formulario cuando cambia un filtro (el formulario actualiza la búsqueda solo). Se descartan
// los vacíos, la página vuelve a 1 y cambiar un nivel del lugar borra los niveles de abajo (otro país tiene otras regiones, etc.).
export function hrefFromFormValues(entries: Iterable<[string, unknown]>, changedField: string): string {
  const allowed = new Set(["therapy", "country", "region", "city", "mode", "vista"]);
  const params = new URLSearchParams();
  // Two checkboxes send "mode" twice: both (or none) means no filter, one means that mode. / Dos casillas envían "mode" dos veces: las dos (o ninguna) = sin filtro, una = ese modo.
  const modes = new Set<ServiceModeCode>();
  for (const [name, value] of entries) {
    if (name === "mode") {
      const parsed = modeSchema.safeParse(typeof value === "string" ? value.trim() : undefined);
      if (parsed.success) modes.add(parsed.data);
    } else if (allowed.has(name) && typeof value === "string" && value.trim() !== "") {
      params.set(name, value.trim());
    }
  }
  const onlyMode = modes.size === 1 ? [...modes][0] : undefined;
  if (onlyMode) params.set("mode", onlyMode);
  // The view travels with the form so a filter change keeps it; anything but "lista" is dropped. / La vista viaja con el formulario para que cambiar un filtro la conserve; todo lo que no sea "lista" se descarta.
  if (params.get("vista") !== "lista") params.delete("vista");
  if (changedField === "country") {
    params.delete("region");
    params.delete("city");
  }
  if (changedField === "region") params.delete("city");
  const text = params.toString();
  return text ? `/buscar?${text}` : "/buscar";
}

// The filters of a search as one text, without the page: two searches with the same text show the same form. / Los filtros de una búsqueda como un solo texto, sin la página: dos búsquedas con el mismo texto muestran el mismo formulario.
export function filtersKeyOf(query: SearchQuery): string {
  return hrefOf(filterParams(query));
}

// Same text for an address built by the form (what it is about to push). / El mismo texto para una dirección armada por el formulario (lo que está por empujar).
export function filtersKeyOfHref(href: string): string {
  const params = new URL(href, "http://localhost").searchParams;
  return filtersKeyOf(parseSearchQuery(Object.fromEntries(params.entries())));
}
