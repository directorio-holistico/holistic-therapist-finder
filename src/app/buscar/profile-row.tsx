// One result as a compact row: photo, name, therapies (one line of text) and country flag. The whole row is the link (the name carries it), so it is a big tap target.
// Un resultado como fila compacta: foto, nombre, terapias y bandera del país. Toda la fila es el enlace (lo lleva el nombre): un blanco grande para tocar.

import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CountryFlag } from "@/components/country-flag";
import { capItems } from "@/lib/card-view";
import type { SearchCard } from "@/lib/search";

const MAX_THERAPIES = 3;

export function ProfileRow({ card }: { card: SearchCard }) {
  const { shown, hidden } = capItems(card.therapyShorts, MAX_THERAPIES);
  return (
    <article className="relative flex min-w-0 items-center gap-3 rounded-2xl border border-linea bg-superficie p-3 shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-acento motion-safe:transition-shadow motion-safe:hover:shadow-md">
      <Avatar name={card.displayName} photoPath={card.photoPath} size="md" />
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg font-semibold leading-tight text-tinta">
          <Link className="outline-none after:absolute after:inset-0 after:content-['']" href={`/terapeuta/${card.profileId}`}>
            {card.displayName}
          </Link>
        </h3>
        {/* One line of text (two at most, then an ellipsis) instead of one pill per therapy: pills stack one per line on a phone and make the row very tall.
            Una línea de texto (dos como máximo, después puntos suspensivos) en vez de una cápsula por terapia: en el celular las cápsulas se apilan una por renglón y la fila queda altísima. */}
        {shown.length > 0 && (
          <p className="mt-1 line-clamp-2 text-sm text-tinta">
            <span className="sr-only">Terapias: </span>
            {shown.join(" · ")}
            {hidden > 0 && (
              <>
                {" "}
                <span className="whitespace-nowrap text-apagado">· y {hidden} más</span>
              </>
            )}
          </p>
        )}
      </div>
      <CountryFlag iso={card.countryIso} name={card.countryName} inline />
    </article>
  );
}
