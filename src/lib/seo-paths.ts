// Public paths that search engines should find, in one place. PURE code: no database, nothing is written.
// Profile pages come from the database (see sitemap.ts); this file only turns profile ids into URLs.
// "/buscar" is left out on purpose: it is a filter page, not content to index.
// Rutas públicas que los buscadores deben encontrar, en un solo lugar. Código PURO: sin base, no se escribe nada.
// Los perfiles salen de la base (ver sitemap.ts); este archivo solo convierte ids de perfil en URLs.
// "/buscar" queda afuera a propósito: es una página de filtros, no contenido para indexar.

import { PUBLIC_PAGES } from "@/lib/legal";
import { profilePath } from "@/lib/profile-meta";
import { type SeoIndex, seoPaths } from "@/lib/seo-places";
import { SITE_URL } from "@/lib/site";

export function sitemapPaths(): string[] {
  return ["/", "/terapias", "/legal", ...PUBLIC_PAGES.map((doc) => `/legal/${doc.slug}`)];
}

// The home page is the bare site address (no trailing slash), as in the canonical URL. / La home es la dirección pelada del sitio (sin barra final), igual que la URL canónica.
export function sitemapUrls(): string[] {
  return sitemapPaths().map((path) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`));
}

// One URL per published profile id; blank ids and repeats are dropped. / Una URL por id de perfil publicado; se descartan vacíos y repetidos.
export function profileSitemapUrls(profileIds: readonly string[]): string[] {
  const unique = new Set(profileIds.map((id) => id.trim()).filter((id) => id !== ""));
  return [...unique].map((id) => `${SITE_URL}${profilePath(id)}`);
}

// One URL per therapy page, therapy + country page and therapy + city page that exists (only those that reach the minimum, ADR-0005).
// Una URL por cada página de terapia, de terapia + país y de terapia + ciudad que existe (solo las que llegan al mínimo, ADR-0005).
export function seoSitemapUrls(index: SeoIndex): string[] {
  return seoPaths(index).map((path) => `${SITE_URL}${path}`);
}
