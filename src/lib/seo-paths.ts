// Public paths that search engines should find, in one place. PURE code: no database, nothing is written.
// Profile pages are NOT here yet: they are added in a later step, after the owner decides that profiles may appear in search engines.
// "/buscar" is left out on purpose: it is a filter page, not content to index.
// Rutas públicas que los buscadores deben encontrar, en un solo lugar. Código PURO: sin base, no se escribe nada.
// Los perfiles NO están todavía: se suman en un paso posterior, cuando el dueño decida que los perfiles pueden salir en buscadores.
// "/buscar" queda afuera a propósito: es una página de filtros, no contenido para indexar.

import { PUBLIC_PAGES } from "@/lib/legal";
import { SITE_URL } from "@/lib/site";

export function sitemapPaths(): string[] {
  return ["/", "/legal", ...PUBLIC_PAGES.map((doc) => `/legal/${doc.slug}`)];
}

// The home page is the bare site address (no trailing slash), as in the canonical URL. / La home es la dirección pelada del sitio (sin barra final), igual que la URL canónica.
export function sitemapUrls(): string[] {
  return sitemapPaths().map((path) => (path === "/" ? SITE_URL : `${SITE_URL}${path}`));
}
