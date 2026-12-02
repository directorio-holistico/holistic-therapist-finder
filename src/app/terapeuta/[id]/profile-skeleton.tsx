// Loading placeholder of a public profile: photo, name, a few lines and the contact button, so the page does not jump when the real profile arrives.
// Marcador de carga de un perfil público: foto, nombre, unas líneas y el botón de contacto, así la página no salta cuando llega el perfil real.

const BLOCK = "rounded-lg bg-linea motion-safe:animate-pulse";

export function ProfileSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Cargando el perfil…</span>
      <div aria-hidden="true">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div className="size-36 shrink-0 rounded-full bg-linea motion-safe:animate-pulse sm:size-44" />
          <div className="flex w-full flex-col items-center gap-3 sm:items-start">
            <div className={`h-9 w-64 max-w-full ${BLOCK}`} />
            <div className={`h-5 w-40 ${BLOCK}`} />
            <div className={`h-11 w-44 rounded-full bg-linea motion-safe:animate-pulse`} />
          </div>
        </div>
        <div className="mt-8 space-y-3">
          <div className={`h-5 w-full ${BLOCK}`} />
          <div className={`h-5 w-11/12 ${BLOCK}`} />
          <div className={`h-5 w-3/4 ${BLOCK}`} />
        </div>
        <div className={`mt-8 h-32 w-full ${BLOCK}`} />
      </div>
    </div>
  );
}
