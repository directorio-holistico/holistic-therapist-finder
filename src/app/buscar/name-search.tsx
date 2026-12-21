// "Buscar por nombre": a plain GET form (works without JavaScript) that sends only the name. It is separate from the filters on purpose:
// a name search ignores terapia, país and modo. The page shows how to go back to the filters.
// "Buscar por nombre": un formulario GET común (funciona sin JavaScript) que envía solo el nombre. Va separado de los filtros a propósito:
// la búsqueda por nombre ignora terapia, país y modo. La página muestra cómo volver a los filtros.

import { NAME_MAX_LENGTH, NAME_MIN_LENGTH, type SearchQuery } from "@/lib/search-query";

export function NameSearch({ query }: { query: SearchQuery }) {
  return (
    // `key` rebuilds the form when the name changes from outside (the header link, back and forward, a shared link), because the input is not controlled.
    // `key` rearma el formulario cuando el nombre cambia desde afuera (el enlace del encabezado, atrás y adelante, un enlace compartido), porque el campo no es controlado.
    <form key={query.name ?? ""} action="/buscar" method="get" role="search" aria-label="Buscar por nombre" autoComplete="off" className="rounded-2xl border border-linea bg-superficie p-5 shadow-sm">
      {query.view === "list" && <input type="hidden" name="vista" value="lista" />}
      <label htmlFor="q" className="mb-1 block text-sm font-semibold text-tinta">Buscar por nombre</label>
      <div className="flex flex-wrap gap-2">
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query.name ?? ""}
          minLength={NAME_MIN_LENGTH}
          maxLength={NAME_MAX_LENGTH}
          required
          placeholder="Por ejemplo: Lucía Ferrante"
          aria-describedby="q-hint"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-campo bg-superficie px-3 py-2 text-base text-tinta placeholder:text-apagado focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-acento"
        />
        <button
          type="submit"
          className="min-h-11 rounded-full bg-boton px-6 text-sm font-semibold text-boton-texto hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
        >
          Buscar
        </button>
      </div>
      <p id="q-hint" className="mt-1 text-sm text-apagado">Escribí al menos {NAME_MIN_LENGTH} letras. No hace falta poner las tildes.</p>
    </form>
  );
}
