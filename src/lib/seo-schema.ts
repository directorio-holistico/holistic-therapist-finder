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
