// "Consultas de tu contacto": how many times visitors asked to see the therapist's phone or mail. Clicks, not messages received.
// "Consultas de tu contacto": cuántas veces los visitantes pidieron ver el teléfono o el mail del terapeuta. Son clics, no mensajes recibidos.

import { formatDay, type ContactRevealStats } from "@/lib/contact-reveals";

export function ContactStats({ stats }: { stats: ContactRevealStats }) {
  const since = stats.since !== null ? formatDay(stats.since) : null;
  return (
    <section aria-labelledby="consultas-contacto" className="mt-6 rounded-xl border border-linea bg-superficie p-5">
      <h2 id="consultas-contacto" className="font-display text-xl font-semibold text-tinta">Consultas de tu contacto</h2>
      <p className="mt-2 text-tinta">
        <strong className="font-semibold">{stats.last30Days}</strong> en los últimos 30 días
        {since !== null && stats.total > 0 && (
          <>
            {" · "}
            <strong className="font-semibold">{stats.total}</strong> desde el {since}
          </>
        )}
      </p>
      <p className="mt-1 text-sm text-apagado">Cuenta cada vez que alguien pidió ver tu teléfono o mail; no significa que te haya escrito.</p>
    </section>
  );
}
