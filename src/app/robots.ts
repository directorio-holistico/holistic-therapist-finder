// robots.txt: what crawlers may visit. Pages that must stay out of the index use "noindex" in their own metadata, NOT a block here:
// a crawler that cannot open a page never sees its "noindex".
// robots.txt: qué pueden visitar los rastreadores. Las páginas que no deben indexarse usan "noindex" en su propia metadata, NO un bloqueo acá:
// un rastreador que no puede abrir una página nunca ve su "noindex".

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/ingresar", "/mi-perfil"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
