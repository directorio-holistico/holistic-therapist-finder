// Loading placeholder of the search page: the shape of the form and of a few result cards, so the page does not jump when the real content arrives.
// Marcador de carga de la página de búsqueda: la forma del formulario y de unas tarjetas de resultado, así la página no salta cuando llega el contenido real.

const BLOCK = "rounded-lg bg-linea motion-safe:animate-pulse";

export function SearchSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mt-4">
      <span className="sr-only">Cargando la búsqueda…</span>
      <div aria-hidden="true">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={`h-16 ${BLOCK}`} />
          <div className={`h-16 ${BLOCK}`} />
          <div className={`h-16 ${BLOCK}`} />
          <div className={`h-16 ${BLOCK}`} />
        </div>
        <div className={`mt-8 h-8 w-48 ${BLOCK}`} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="flex flex-col items-center rounded-2xl border border-linea bg-superficie p-6">
              <div className="size-24 rounded-full bg-linea motion-safe:animate-pulse" />
              <div className={`mt-4 h-5 w-40 ${BLOCK}`} />
              <div className={`mt-3 h-4 w-56 max-w-full ${BLOCK}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
