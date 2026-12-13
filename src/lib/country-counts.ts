// Number of published therapists per country (fixed total, it does not follow the search filters): the flag and the number shown next
// to the total of the search page. It reads the view public_country_counts, which carries only numbers.
// Cantidad de terapeutas publicados por país (total fijo, no sigue los filtros de la búsqueda): la bandera y el número que se muestran
// junto al total de la página de búsqueda. Lee la vista public_country_counts, que lleva solo números.

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;

export type CountryCount = { countryId: number; countryIso: string | null; countryName: string; count: number };

const rowSchema = z.object({
  country_id: z.number().int(),
  country_name: z.string().trim().min(1),
  country_iso: z.string().nullable().optional(),
  therapist_count: z.number().int().min(1),
});

// Rows that do not fit (no name, count below 1, odd types) are dropped, never an error. Biggest country first, then by name.
// Las filas que no encajan (sin nombre, cantidad menor a 1, tipos raros) se descartan, nunca es un error. Primero el país más grande, luego por nombre.
export function parseCountryCounts(rows: unknown): CountryCount[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .flatMap((row) => {
      const parsed = rowSchema.safeParse(row);
      if (!parsed.success) return [];
      const { country_id, country_name, country_iso, therapist_count } = parsed.data;
      return [{ countryId: country_id, countryIso: country_iso?.trim() ? country_iso.trim().toUpperCase() : null, countryName: country_name, count: therapist_count }];
    })
    .sort((a, b) => b.count - a.count || a.countryName.localeCompare(b.countryName, "es") || a.countryId - b.countryId);
}

// A failure gives an empty list: this is extra information and must never break the search. There are far fewer than 300 countries,
// so one page is enough (the database caps a read at 1,000 rows). / Una falla da lista vacía: es información extra y nunca debe romper la búsqueda.
// Hay muchos menos de 300 países, así que alcanza una página (la base limita la lectura a 1.000 filas).
export async function loadCountryCounts(client: Client): Promise<CountryCount[]> {
  const { data, error } = await client.from("public_country_counts").select("country_id, country_name, country_iso, therapist_count").limit(300);
  if (error) return [];
  return parseCountryCounts(data);
}
