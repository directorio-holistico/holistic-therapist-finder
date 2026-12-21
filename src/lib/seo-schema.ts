// Structured data (JSON-LD) for the home page: only the site name, its address and its publisher's NAME. No contact data.
// Datos estructurados (JSON-LD) de la home: solo el nombre del sitio, su dirección y el NOMBRE de quien lo edita. Sin datos de contacto.
// PURE code: no database. / Código PURO: sin base.

import { BRAND_NAME } from "@/lib/brand";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "es",
    publisher: { "@type": "Organization", name: BRAND_NAME },
  };
}

// Breadcrumb trail of the therapy and place pages (search engines show it under the title). No contact data.
// Migas de pan de las páginas de terapia y lugar (los buscadores las muestran bajo el título). Sin datos de contacto.
export function breadcrumbJsonLd(items: readonly { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

// JSON for a <script type="application/ld+json">: "<" is escaped so that no text can close the tag.
// JSON para un <script type="application/ld+json">: se escapa "<" para que ningún texto pueda cerrar la etiqueta.
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
