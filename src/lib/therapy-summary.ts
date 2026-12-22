// What a therapy card on "/terapias" shows besides the name: up to 6 faces and the countries with how many therapists each. PURE code: no database.
// It only reads rows that are already public (view public_profile_cards). The rows arrive already sorted like the search (see seo-places.ts).
// Lo que muestra la tarjeta de una terapia en "/terapias" además del nombre: unas caras y los países con cuántos terapeutas tiene cada uno. Código PURO: sin base.
// Solo lee filas que ya son públicas (vista public_profile_cards). Las filas llegan ya ordenadas como la búsqueda (ver seo-places.ts).

import type { PlaceRow } from "@/lib/seo-places";

export const MAX_FACES = 6;
export const MAX_COUNTRIES = 4;

export type Face = { id: string; name: string; photoPath: string | null };
export type CountryCount = { iso: string | null; name: string; count: number };
export type TherapySummary = {
  faces: Face[];
  /** People of the therapy that are not in the faces row. / Personas de la terapia que no están en la fila de caras. */
  hiddenPeople: number;
  countries: CountryCount[];
  /** Countries left out of the list. / Países que quedaron afuera de la lista. */
  hiddenCountries: number;
};

export function summarizeTherapy(rows: readonly PlaceRow[], maxFaces: number = MAX_FACES, maxCountries: number = MAX_COUNTRIES): TherapySummary {
  // People with a photo first, then people without one (they show their initials) while there is room; each group keeps the order received.
  // Primero las personas con foto, después las que no tienen (muestran sus iniciales) mientras haya lugar; cada grupo conserva el orden recibido.
  const withPhoto: Face[] = [];
  const withoutPhoto: Face[] = [];
  for (const row of rows) {
    const id = row.profile_id;
    const name = row.display_name?.trim();
    if (!id || !name) continue;
    const photoPath = row.photo_path?.trim();
    if (photoPath) withPhoto.push({ id, name, photoPath });
    else withoutPhoto.push({ id, name, photoPath: null });
  }
  const faces = [...withPhoto, ...withoutPhoto].slice(0, Math.max(0, maxFaces));

  const byCountry = new Map<string, CountryCount>();
  for (const row of rows) {
    const name = row.country_name?.trim();
    if (!name) continue;
    const found = byCountry.get(name);
    if (found) found.count += 1;
    else byCountry.set(name, { iso: row.country_iso?.trim() ? row.country_iso.trim().toUpperCase() : null, name, count: 1 });
  }
  const all = [...byCountry.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));

  return {
    faces,
    hiddenPeople: faces.length > 0 ? Math.max(0, rows.length - faces.length) : 0,
    countries: all.slice(0, Math.max(0, maxCountries)),
    hiddenCountries: Math.max(0, all.length - Math.max(0, maxCountries)),
  };
}
