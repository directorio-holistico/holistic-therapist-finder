// One result as a compact row: photo, name, therapies (whole names, +N for the rest) and country flag. The whole row is the link (the name carries it), so it is a big tap target.
// Un resultado como fila compacta: foto, nombre, terapias y bandera del país. Toda la fila es el enlace (lo lleva el nombre): un blanco grande para tocar.

import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CountryFlag } from "@/components/country-flag";
import type { SearchCard } from "@/lib/search";
import { TherapyLine } from "./therapy-line";

export function ProfileRow({ card }: { card: SearchCard }) {
  return (
    <article className="relative flex min-w-0 items-center gap-3 rounded-2xl border border-linea bg-superficie p-3 shadow-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-acento motion-safe:transition-shadow motion-safe:hover:shadow-md">
      <Avatar name={card.displayName} photoPath={card.photoPath} size="md" />
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg font-semibold leading-tight text-tinta">
          <Link className="outline-none after:absolute after:inset-0 after:content-['']" href={`/terapeuta/${card.profileId}`}>
            {card.displayName}
          </Link>
        </h3>
        <TherapyLine names={card.therapyShorts} />
      </div>
      <CountryFlag iso={card.countryIso} name={card.countryName} inline />
    </article>
  );
}
