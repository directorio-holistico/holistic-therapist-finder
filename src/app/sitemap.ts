// sitemap.xml: public pages for search engines = home + therapy list + legal pages + one URL per PUBLISHED profile + one URL per therapy
// and therapy + place page that reaches the minimum (ADR-0005).
// Everything is read per request with the public (anonymous) key from the view public_profile_cards, which only holds published profiles
// and has no phone or mail. If the read fails, the sitemap still answers with the static pages (it never returns an error to Google).
// sitemap.xml: páginas públicas para los buscadores = home + lista de terapias + páginas legales + una URL por perfil PUBLICADO + una URL por
// cada página de terapia y de terapia + lugar que llega al mínimo (ADR-0005).
// Todo se lee por pedido con la clave pública (anónima) de la vista public_profile_cards, que solo tiene perfiles publicados
// y no tiene teléfono ni mail. Si la lectura falla, el sitemap responde igual con las páginas fijas (nunca le devuelve un error a Google).

import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { buildSeoIndex, type PlaceRow } from "@/lib/seo-places";
import { profileSitemapUrls, seoSitemapUrls, sitemapUrls } from "@/lib/seo-paths";
import { loadPublishedRows } from "@/lib/seo-rows";
import { createAnonClient } from "@/lib/supabase/anon-client";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // per request: the build has no database keys / por pedido: el build no tiene claves de la base
  let rows: PlaceRow[] = [];
  try {
    rows = await loadPublishedRows(createAnonClient());
  } catch {
    rows = [];
  }
  const profileUrls = profileSitemapUrls(rows.map((row) => row.profile_id ?? ""));
  const placeUrls = seoSitemapUrls(buildSeoIndex(rows));
  return [...sitemapUrls(), ...profileUrls, ...placeUrls].map((url) => ({ url }));
}
