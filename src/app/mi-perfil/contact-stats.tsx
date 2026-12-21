// "Consultas de tu contacto": how many times visitors asked to see the therapist's phone or mail. Clicks, not messages received.
// Two big numbers on warm tiles, with the site colours only (gold stripe, cream tiles, accent numbers).
// "Consultas de tu contacto": cuántas veces los visitantes pidieron ver el teléfono o el mail del terapeuta. Son clics, no mensajes recibidos.
// Dos números grandes en recuadros cálidos, solo con los colores del sitio (franja dorada, recuadros crema, números en el color de acento).

import { formatDay, type ContactRevealStats } from "@/lib/contact-reveals";

const ICON = { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", width: 22, height: 22, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

// A number tile. The label comes first in the markup (so a screen reader says "en los últimos 30 días: 5"), the number is drawn above it.
// Un recuadro con número. La etiqueta va primero en el código (el lector de pantalla dice "en los últimos 30 días: 5"), el número se dibuja arriba.
function Tile({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col-reverse items-center justify-center rounded-xl bg-fondo px-3 py-4 text-center">
      <dt className="mt-1 text-sm text-tinta">{label}</dt>
      <dd className="font-display text-5xl font-semibold leading-none text-acento">{value}</dd>
    </div>
  );
}

export function ContactStats({ stats }: { stats: ContactRevealStats }) {
  const since = stats.since !== null ? formatDay(stats.since) : null;
  const showTotal = since !== null && stats.total > 0;
  return (
    <section aria-labelledby="consultas-contacto" className="mt-6 overflow-hidden rounded-xl border border-linea bg-superficie shadow-sm">
      <div aria-hidden="true" className="h-1.5 bg-oro" />
      <div className="p-5">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-oro/25 text-acento">
            <svg {...ICON}>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </span>
          <h2 id="consultas-contacto" className="font-display text-xl font-semibold text-tinta">Consultas de tu contacto</h2>
        </div>
        <dl className={`mt-4 grid gap-3 ${showTotal ? "grid-cols-2" : "grid-cols-1"}`}>
          <Tile value={stats.last30Days} label="en los últimos 30 días" />
          {showTotal && <Tile value={stats.total} label={`desde el ${since}`} />}
        </dl>
        <p className="mt-3 text-sm text-apagado">Cuenta cada vez que alguien pidió ver tu teléfono o mail; no significa que te haya escrito.</p>
      </div>
    </section>
  );
}
