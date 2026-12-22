// Pages "therapy" and "therapy + place" (ADR-0005): which pages exist, with which therapists. PURE code: no database, nothing is written.
// It receives the rows of the public view public_profile_cards (published profiles only) and groups them.
// Rules (owner decision 21/12/2026): a therapy page exists with 1 or more published therapists; a therapy + country page and a
// therapy + city page need 2 or more. Below the minimum the page does not exist (404) and is not in the sitemap.
// Páginas "terapia" y "terapia + lugar" (ADR-0005): qué páginas existen y con qué terapeutas. Código PURO: sin base, no se escribe nada.
// Recibe las filas de la vista pública public_profile_cards (solo perfiles publicados) y las agrupa.
// Reglas (decisión del titular, 21/12/2026): la página de una terapia existe con 1 o más terapeutas publicados; la de terapia + país
// y la de terapia + ciudad necesitan 2 o más. Debajo del mínimo la página no existe (404) y no está en el sitemap.

import type { SearchRow } from "@/lib/search";
import { slugify } from "@/lib/slug";

export const MIN_THERAPY_PROFILES = 1;
export const MIN_PLACE_PROFILES = 2;

export type PlaceRow = SearchRow & { country_id?: number | null; city_id?: number | null; approved_at?: string | null };

export type CityPage = { id: number; slug: string; name: string; rows: PlaceRow[] };
export type CountryPage = { id: number; slug: string; name: string; iso: string | null; rows: PlaceRow[]; cities: CityPage[] };
export type TherapyPage = { id: number; slug: string; name: string; short: string; rows: PlaceRow[]; countries: CountryPage[] };
export type SeoIndex = { therapies: TherapyPage[] };

// Same order as the search page when ANY filter is chosen (therapy and/or place): it mirrors the ORDER BY of the database function
// search_profiles (migration 20261127110000), which is the source of truth: pinned first, then with a photo, then with current prices,
// then the oldest approval, then the id (always the same order). If that ORDER BY changes, change this too (tests/seo-places.test.ts).
// The daily rotation of the unfiltered main page does NOT apply here: these pages always have a therapy.
// Mismo orden que la página de búsqueda cuando se elige CUALQUIER filtro (terapia y/o lugar): replica el ORDER BY de la función de base
// search_profiles (migración 20261127110000), que es la fuente de verdad: fijados primero, luego con foto, luego con precios al día,
// luego la aprobación más antigua, luego el id (siempre el mismo orden). Si ese ORDER BY cambia, hay que cambiar esto también.
// La rotación diaria de la página principal sin filtros NO aplica acá: estas páginas siempre tienen una terapia.
const present = (value: unknown): boolean => value !== null && value !== undefined;

// Ascending text order with missing values last, like the database (a < b, never localeCompare: ids are uuids).
// Orden de texto ascendente con los valores faltantes al final, como la base (a < b, nunca localeCompare: los ids son uuid).
function ascendingNullsLast(a: string | null | undefined, b: string | null | undefined): number {
  if (typeof a !== "string" || typeof b !== "string") return Number(typeof a !== "string") - Number(typeof b !== "string");
  return a < b ? -1 : a > b ? 1 : 0;
}

function sortRows(rows: readonly PlaceRow[]): PlaceRow[] {
  return [...rows].sort(
    (a, b) =>
      Number(b.is_pinned === true) - Number(a.is_pinned === true) ||
      Number(present(b.photo_path)) - Number(present(a.photo_path)) ||
      Number(b.rates_current === true) - Number(a.rates_current === true) ||
      ascendingNullsLast(a.approved_at, b.approved_at) ||
      ascendingNullsLast(a.profile_id, b.profile_id),
  );
}

// One slug per id. If two different ids give the same slug, both get "-id" so that no URL points to two things.
// Un slug por id. Si dos ids distintos dan el mismo slug, ambos reciben "-id" para que ninguna URL apunte a dos cosas.
function assignSlugs(items: ReadonlyMap<number, string>): Map<number, string> {
  const bases = new Map<number, string>();
  const uses = new Map<string, number>();
  for (const [id, label] of items) {
    const base = slugify(label) || `x-${id}`;
    bases.set(id, base);
    uses.set(base, (uses.get(base) ?? 0) + 1);
  }
  const result = new Map<number, string>();
  for (const [id, base] of bases) result.set(id, (uses.get(base) ?? 0) > 1 ? `${base}-${id}` : base);
  return result;
}

type CityAcc = { id: number; name: string; rows: PlaceRow[] };
type CountryAcc = { id: number; name: string; iso: string | null; rows: PlaceRow[]; cities: Map<number, CityAcc> };
type TherapyAcc = { id: number; name: string; short: string; rows: PlaceRow[]; countries: Map<number, CountryAcc> };

export function buildSeoIndex(rows: readonly PlaceRow[]): SeoIndex {
  const therapies = new Map<number, TherapyAcc>();
  const countryNames = new Map<number, string>();
  const cityNames = new Map<number, Map<number, string>>(); // countryId -> (cityId -> name)
  const seenProfiles = new Set<string>();

  for (const row of rows) {
    const profileId = row.profile_id;
    if (!profileId || seenProfiles.has(profileId)) continue;
    seenProfiles.add(profileId);
    const ids = row.therapy_ids ?? [];
    const names = row.therapy_names ?? [];
    if (ids.length === 0 || ids.length !== names.length) continue; // not aligned: better to skip than to guess / desalineado: mejor saltear que adivinar
    const shorts = row.therapy_short_names ?? [];
    const shortsAligned = shorts.length === ids.length;
    const countryId = row.country_id ?? null;
    const countryName = row.country_name ?? null;
    const cityId = row.city_id ?? null;
    const cityName = row.city_name ?? null;
    const hasCountry = countryId !== null && Boolean(countryName);
    const hasCity = hasCountry && cityId !== null && Boolean(cityName);
    if (hasCountry && countryId !== null && countryName) countryNames.set(countryId, countryName);
    if (hasCity && countryId !== null && cityId !== null && cityName) {
      const inCountry = cityNames.get(countryId) ?? new Map<number, string>();
      inCountry.set(cityId, cityName);
      cityNames.set(countryId, inCountry);
    }

    const doneInRow = new Set<number>();
    for (let index = 0; index < ids.length; index += 1) {
      const therapyId = ids[index];
      const name = names[index];
      if (therapyId === undefined || !name || doneInRow.has(therapyId)) continue;
      doneInRow.add(therapyId);
      const short = (shortsAligned ? shorts[index]?.trim() : "") || name;
      const therapy = therapies.get(therapyId) ?? { id: therapyId, name, short, rows: [], countries: new Map<number, CountryAcc>() };
      therapies.set(therapyId, therapy);
      therapy.rows.push(row);
      if (!hasCountry || countryId === null || !countryName) continue;
      const country = therapy.countries.get(countryId) ?? { id: countryId, name: countryName, iso: row.country_iso ?? null, rows: [], cities: new Map<number, CityAcc>() };
      therapy.countries.set(countryId, country);
      country.rows.push(row);
      if (!hasCity || cityId === null || !cityName) continue;
      const city = country.cities.get(cityId) ?? { id: cityId, name: cityName, rows: [] };
      country.cities.set(cityId, city);
      city.rows.push(row);
    }
  }

  const therapySlugs = assignSlugs(new Map([...therapies.values()].map((t) => [t.id, t.short])));
  const countrySlugs = assignSlugs(countryNames);
  const citySlugs = new Map<number, Map<number, string>>();
  for (const [countryId, inCountry] of cityNames) citySlugs.set(countryId, assignSlugs(inCountry));

  const pages: TherapyPage[] = [];
  for (const therapy of therapies.values()) {
    if (therapy.rows.length < MIN_THERAPY_PROFILES) continue;
    const countries: CountryPage[] = [];
    for (const country of therapy.countries.values()) {
      if (country.rows.length < MIN_PLACE_PROFILES) continue;
      const cities: CityPage[] = [];
      for (const city of country.cities.values()) {
        if (city.rows.length < MIN_PLACE_PROFILES) continue;
        cities.push({ id: city.id, slug: citySlugs.get(country.id)?.get(city.id) ?? `x-${city.id}`, name: city.name, rows: sortRows(city.rows) });
      }
      cities.sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name, "es"));
      countries.push({ id: country.id, slug: countrySlugs.get(country.id) ?? `x-${country.id}`, name: country.name, iso: country.iso, rows: sortRows(country.rows), cities });
    }
    countries.sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name, "es"));
    pages.push({ id: therapy.id, slug: therapySlugs.get(therapy.id) ?? `x-${therapy.id}`, name: therapy.name, short: therapy.short, rows: sortRows(therapy.rows), countries });
  }
  pages.sort((a, b) => a.short.localeCompare(b.short, "es"));
  return { therapies: pages };
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function findTherapy(index: SeoIndex, slug: string): TherapyPage | null {
  return index.therapies.find((therapy) => same(therapy.slug, slug)) ?? null;
}
export function findCountry(therapy: TherapyPage, slug: string): CountryPage | null {
  return therapy.countries.find((country) => same(country.slug, slug)) ?? null;
}
export function findCity(country: CountryPage, slug: string): CityPage | null {
  return country.cities.find((city) => same(city.slug, slug)) ?? null;
}

export const therapyPath = (therapy: TherapyPage) => `/terapias/${therapy.slug}`;
export const countryPath = (therapy: TherapyPage, country: CountryPage) => `${therapyPath(therapy)}/${country.slug}`;
export const cityPath = (therapy: TherapyPage, country: CountryPage, city: CityPage) => `${countryPath(therapy, country)}/${city.slug}`;

// Every path that exists (without the "/terapias" index). Used by the sitemap. / Todas las rutas que existen (sin el índice "/terapias"). Las usa el sitemap.
export function seoPaths(index: SeoIndex): string[] {
  const paths: string[] = [];
  for (const therapy of index.therapies) {
    paths.push(therapyPath(therapy));
    for (const country of therapy.countries) {
      paths.push(countryPath(therapy, country));
      for (const city of country.cities) paths.push(cityPath(therapy, country, city));
    }
  }
  return paths;
}
