// Search through the database function search_profiles (the database decides who is visible and in which group) and
// records unmet demand with log_search. Result rows are turned into plain cards for the page.
// Búsqueda con la función de base search_profiles (la base decide quién se ve y en qué grupo) y registro de demanda no
// cubierta con log_search. Las filas de resultado se convierten en tarjetas simples para la página.

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";
import { MAX_PAGE, PAGE_SIZE, type ServiceModeCode } from "@/lib/search-query";

type Client = SupabaseClient<Database>;

export type RateFrom = { audience: string; amount: number; currency: string };

export type SearchCard = {
  profileId: string;
  group: number;
  displayName: string;
  headline: string | null;
  place: string;
  // ISO 3166-1 alpha-2 code of the country (e.g. "AR"), or null. / Código ISO 3166-1 alfa-2 del país (ej. "AR"), o null.
  countryIso: string | null;
  countryName: string | null;
  // Path of the photo inside the public bucket, or null. / Ruta de la foto dentro del bucket público, o null.
  photoPath: string | null;
  therapies: string[];
  // Short names, same order as `therapies`; equal to the full name when a therapy has none. / Nombres cortos, mismo orden que `therapies`; igual al nombre completo si la terapia no tiene.
  therapyShorts: string[];
  serviceModes: string[];
  sessionFormats: string[];
  languages: string[];
  rates: RateFrom[];
  ratesConfirmedAt: string | null;
  ratesCurrent: boolean;
  isPinned: boolean;
};

export type SearchPage = { cards: SearchCard[]; total: number };

// Only the columns the page uses; the real row type from the database is assignable to this.
// Solo las columnas que usa la página; el tipo real de la fila de la base es asignable a este.
export type SearchRow = {
  result_group?: number | null;
  total_count?: number | null;
  profile_id?: string | null;
  display_name?: string | null;
  photo_path?: string | null;
  headline?: string | null;
  city_name?: string | null;
  region_name?: string | null;
  country_name?: string | null;
  country_iso?: string | null;
  therapy_ids?: number[] | null;
  therapy_names?: string[] | null;
  therapy_short_names?: string[] | null;
  service_modes?: string[] | null;
  session_formats?: string[] | null;
  languages?: string[] | null;
  rates_from?: unknown;
  rates_confirmed_at?: string | null;
  rates_current?: boolean | null;
  is_pinned?: boolean | null;
};

const ratesFromSchema = z.record(
  z.string(),
  z.object({ amount: z.coerce.number().finite(), currency: z.string().min(1).max(8) }),
);

// jsonb { audience: { amount, currency } } -> list, in the order own_country first. Anything odd gives an empty list.
// jsonb { audiencia: { monto, moneda } } -> lista, con own_country primero. Cualquier rareza da una lista vacía.
export function parseRatesFrom(value: unknown): RateFrom[] {
  const parsed = ratesFromSchema.safeParse(value);
  if (!parsed.success) return [];
  return Object.entries(parsed.data)
    .map(([audience, { amount, currency }]) => ({ audience, amount, currency }))
    .sort((a, b) => (a.audience === "own_country" ? -1 : b.audience === "own_country" ? 1 : a.audience.localeCompare(b.audience)));
}

// Therapies of a card: alphabetical (Spanish), but the therapy the visitor searched for goes first (A, B, C searching B -> B, A, C).
// ids and names come aligned from the database (both ordered by id). If they are not aligned, names are kept alphabetical.
// Terapias de una tarjeta: alfabético (español), pero la terapia buscada va primera (A, B, C buscando B -> B, A, C).
// Los ids y los nombres vienen alineados de la base (ambos ordenados por id). Si no lo están, queda el orden alfabético.
export function orderTherapyItems(
  ids: readonly number[] | null | undefined,
  names: readonly string[] | null | undefined,
  shorts: readonly string[] | null | undefined = null,
  searchedId: number | null = null,
): { name: string; short: string }[] {
  const list = names ?? [];
  const aligned = ids != null && ids.length === list.length;
  const shortsAligned = shorts != null && shorts.length === list.length;
  const items = list.map((name, index) => ({
    name,
    short: (shortsAligned ? shorts[index]?.trim() : "") || name,
    id: aligned ? (ids[index] ?? null) : null,
  }));
  items.sort((a, b) => a.name.localeCompare(b.name, "es"));
  const first = searchedId === null ? -1 : items.findIndex((item) => item.id === searchedId);
  if (first > 0) items.unshift(...items.splice(first, 1));
  return items.map(({ name, short }) => ({ name, short }));
}

export function orderTherapies(
  ids: readonly number[] | null | undefined,
  names: readonly string[] | null | undefined,
  searchedId: number | null = null,
): string[] {
  return orderTherapyItems(ids, names, null, searchedId).map((item) => item.name);
}

export function toCard(row: SearchRow, searchedTherapyId: number | null = null): SearchCard | null {
  if (!row.profile_id || !row.display_name) return null;
  const therapyItems = orderTherapyItems(row.therapy_ids, row.therapy_names, row.therapy_short_names, searchedTherapyId);
  const place = [row.city_name, row.region_name, row.country_name].filter((part): part is string => Boolean(part)).join(", ");
  return {
    profileId: row.profile_id,
    group: row.result_group ?? 1,
    displayName: row.display_name,
    photoPath: row.photo_path ?? null,
    headline: row.headline ?? null,
    place,
    countryIso: row.country_iso?.trim() ? row.country_iso.trim().toUpperCase() : null,
    countryName: row.country_name?.trim() ? row.country_name.trim() : null,
    therapies: therapyItems.map((item) => item.name),
    therapyShorts: therapyItems.map((item) => item.short),
    serviceModes: row.service_modes ?? [],
    sessionFormats: row.session_formats ?? [],
    languages: row.languages ?? [],
    rates: parseRatesFrom(row.rates_from),
    ratesConfirmedAt: row.rates_confirmed_at ?? null,
    ratesCurrent: row.rates_current === true,
    isPinned: row.is_pinned === true,
  };
}

export function splitByGroup(cards: readonly SearchCard[]): { group: number; cards: SearchCard[] }[] {
  const groups: { group: number; cards: SearchCard[] }[] = [];
  for (const card of cards) {
    const last = groups[groups.length - 1];
    if (last && last.group === card.group) last.cards.push(card);
    else groups.push({ group: card.group, cards: [card] });
  }
  return groups;
}

// therapyId / locationId null = "Todos" (any therapy / anywhere). The database accepts both as optional.
// therapyId / locationId null = "Todos" (cualquier terapia / cualquier lugar). La base acepta ambos como opcionales.
export type SearchInput = { therapyId: number | null; locationId: number | null; serviceMode: ServiceModeCode | null; page: number };

// Unmet demand is only recorded for a search with a specific therapy AND a specific place.
// La demanda no cubierta solo se registra con una terapia Y un lugar concretos.
export type UnmetSearchInput = { therapyId: number; locationId: number; serviceMode: ServiceModeCode | null };

export async function searchProfiles(client: Client, input: SearchInput): Promise<SearchPage> {
  const { data, error } = await client.rpc("search_profiles", {
    p_therapy_id: input.therapyId ?? undefined,
    p_location_id: input.locationId ?? undefined,
    p_service_mode: input.serviceMode ?? undefined,
    p_limit: PAGE_SIZE,
    p_offset: (input.page - 1) * PAGE_SIZE,
  });
  if (error) throw new Error(`Search failed / La búsqueda falló: ${error.message}`);
  const rows: SearchRow[] = data ?? [];
  const cards = rows.map((row) => toCard(row, input.therapyId)).filter((card): card is SearchCard => card !== null);
  const total = rows.length > 0 ? Number(rows[0]?.total_count ?? rows.length) : 0;
  return { cards, total };
}

// Search by profile name (2-80 characters, checked again by the database function search_profiles_by_name). Nothing is recorded.
// Búsqueda por nombre de perfil (2-80 caracteres, que la función de base search_profiles_by_name vuelve a comprobar). No se registra nada.
export type NameSearchInput = { name: string; page: number };

export async function searchProfilesByName(client: Client, input: NameSearchInput): Promise<SearchPage> {
  const { data, error } = await client.rpc("search_profiles_by_name", {
    p_name: input.name,
    p_limit: PAGE_SIZE,
    p_offset: (input.page - 1) * PAGE_SIZE,
  });
  if (error) throw new Error(`Name search failed / La búsqueda por nombre falló: ${error.message}`);
  const rows: SearchRow[] = data ?? [];
  const cards = rows.map((row) => toCard(row)).filter((card): card is SearchCard => card !== null);
  const total = rows.length > 0 ? Number(rows[0]?.total_count ?? rows.length) : 0;
  return { cards, total };
}

// Group 1 is the chosen place and comes first, so it is complete as soon as a page shows a card of another group or runs out of cards.
// El grupo 1 es el lugar elegido y va primero, así que está completo apenas una página muestra una tarjeta de otro grupo o se queda sin tarjetas.
export function chosenPlaceTally(cards: readonly SearchCard[]): { count: number; done: boolean } {
  return { count: cards.filter((card) => card.group === 1).length, done: cards.some((card) => card.group !== 1) || cards.length < PAGE_SIZE };
}

// How many therapists are in the chosen place (group 1), not counting the remote ones from elsewhere. `firstPage` = cards of page 1 if already read.
// Cuántos terapeutas hay en el lugar elegido (grupo 1), sin contar a los de distancia de otros lados. `firstPage` = tarjetas de la página 1 si ya se leyeron.
export async function countChosenPlace(client: Client, input: Omit<SearchInput, "page">, firstPage?: readonly SearchCard[]): Promise<number> {
  let sum = 0;
  for (let page = 1; page <= MAX_PAGE; page++) {
    const cards = page === 1 && firstPage ? firstPage : (await searchProfiles(client, { ...input, page })).cards;
    const tally = chosenPlaceTally(cards);
    sum += tally.count;
    if (tally.done) break;
  }
  return sum;
}
