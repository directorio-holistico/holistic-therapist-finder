// Empty result: a short message plus up to two ways forward. Presentation only; colours come from the site tokens.
// Resultado vacío: un mensaje corto y hasta dos caminos para seguir. Solo presentación; los colores salen de los tokens del sitio.

import Link from "next/link";
import { Search } from "react-bootstrap-icons";
import type { EmptyAction } from "./empty-actions";

const primary =
  "inline-flex min-h-10 items-center justify-center rounded-full bg-boton px-6 text-sm font-semibold text-boton-texto hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento";
const secondary =
  "inline-flex min-h-10 items-center justify-center rounded-full border border-linea bg-superficie px-6 text-sm font-semibold text-tinta hover:bg-fondo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento";

export function EmptyState({ title, actions, children }: { title: string; actions: EmptyAction[]; children: React.ReactNode }) {
  return (
    <section aria-labelledby="results-title" className="mt-8 flex flex-col items-center rounded-2xl border border-linea bg-superficie p-8 text-center">
      <Search aria-hidden="true" className="size-8 text-apagado" />
      <h2 id="results-title" className="mt-4 font-display text-2xl font-semibold text-tinta">{title}</h2>
      <div className="mt-2 max-w-prose text-tinta">{children}</div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {actions.map((action, index) => (
          <Link key={action.href + action.label} href={action.href} className={index === 0 ? primary : secondary}>
            {action.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
