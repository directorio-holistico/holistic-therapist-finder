// sitemap.xml: public pages for search engines = home + legal pages + one URL per PUBLISHED profile.
// Profiles are read per request with the public (anonymous) key from the view public_profile_cards, which only holds published profiles
// and has no phone or mail. If the read fails, the sitemap still answers with the static pages (it never returns an error to Google).
// sitemap.xml: páginas públicas para los buscadores = home + páginas legales + una URL por perfil PUBLICADO.
// Los perfiles se leen por pedido con la clave pública (anónima) de la vista public_profile_cards, que solo tiene perfiles publicados
// y no tiene teléfono ni mail. Si la lectura falla, el sitemap responde igual con las páginas fijas (nunca le devuelve un error a Google).

import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { profileSitemapUrls, sitemapUrls } from "@/lib/seo-paths";
import { createAnonClient } from "@/lib/supabase/anon-client";

const PAGE_SIZE = 1000; // the API returns at most 1,000 rows per read / la API devuelve como máximo 1.000 filas por lectura
const MAX_PAGES = 50;

async function publishedProfileIds(): Promise<string[]> {
  const client = createAnonClient();
  const ids: string[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data, error } = await client
      .from("public_profile_cards")
      .select("profile_id")
      .order("profile_id", { ascending: true })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    for (const row of data) if (row.profile_id) ids.push(row.profile_id);
    if (data.length < PAGE_SIZE) break;
  }
  return ids;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // per request: the build has no database keys / por pedido: el build no tiene claves de la base
  let profileUrls: string[] = [];
  try {
    profileUrls = profileSitemapUrls(await publishedProfileIds());
  } catch {
    profileUrls = [];
  }
  return [...sitemapUrls(), ...profileUrls].map((url) => ({ url }));
}
