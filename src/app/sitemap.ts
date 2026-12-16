// sitemap.xml: the list of public pages for search engines (home and legal pages for now). / sitemap.xml: la lista de páginas públicas para los buscadores (por ahora, la home y las páginas legales).
// It does not use the clock or the database, so Next prerenders it at build time. / No usa el reloj ni la base, así que Next lo genera al compilar.

import type { MetadataRoute } from "next";
import { sitemapUrls } from "@/lib/seo-paths";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapUrls().map((url) => ({ url }));
}
