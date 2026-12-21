// Reads the published profiles (public view public_profile_cards, no phone or mail) to build the therapy and place pages.
// Paginated: the API returns at most 1,000 rows per read. Only the public (anonymous) client is used.
// Lee los perfiles publicados (vista pública public_profile_cards, sin teléfono ni mail) para armar las páginas de terapia y lugar.
// Paginado: la API devuelve como máximo 1.000 filas por lectura. Solo se usa el cliente público (anónimo).

import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlaceRow } from "@/lib/seo-places";
import type { Database } from "@/lib/supabase/database.types";

const PAGE_SIZE = 1000;
const MAX_PAGES = 50;

export async function loadPublishedRows(client: SupabaseClient<Database>): Promise<PlaceRow[]> {
  const rows: PlaceRow[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data, error } = await client
      .from("public_profile_cards")
      .select(
        "profile_id, display_name, photo_path, headline, approved_at, city_id, city_name, region_name, country_id, country_name, country_iso, therapy_ids, therapy_names, therapy_short_names, service_modes, session_formats, languages, rates_from, rates_confirmed_at, rates_current, is_pinned",
      )
      .order("profile_id", { ascending: true })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) throw new Error(`Could not read published profiles / No se pudieron leer los perfiles publicados: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return rows;
}
