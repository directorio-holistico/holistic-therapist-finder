// Switch between cards and list. Plain links (the view lives in the address), so it works without JavaScript and can be shared.
// Cambia entre tarjetas y lista. Son enlaces comunes (la vista vive en la dirección): funciona sin JavaScript y se puede compartir.

import Link from "next/link";
import { buildSearchHref, withView, type SearchQuery } from "@/lib/search-query";

const base =
  "inline-flex min-h-10 items-center justify-center px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento";

export function ViewToggle({ query }: { query: SearchQuery }) {
  const list = query.view === "list";
  const options = [
    { label: "Tarjetas", active: !list, href: buildSearchHref(withView(query, false), 1) },
    { label: "Lista", active: list, href: buildSearchHref(withView(query, true), 1) },
  ];
  return (
    <nav aria-label="Vista de resultados" className="ml-auto inline-flex overflow-hidden rounded-full border border-linea bg-superficie">
      {options.map((option) => (
        <Link
          key={option.label}
          href={option.href}
          aria-current={option.active ? "true" : undefined}
          className={`${base} ${option.active ? "bg-boton text-boton-texto" : "text-tinta hover:bg-fondo"}`}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
