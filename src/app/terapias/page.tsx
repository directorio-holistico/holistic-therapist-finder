// "/terapias": the list of therapies that have published therapists. It is also the way in for search engines and visitors to each therapy page.
// "/terapias": la lista de terapias que tienen terapeutas publicados. Es también la entrada de buscadores y visitantes a cada página de terapia.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { CountryFlag } from "@/components/country-flag";
import { HealthNotice } from "@/components/health-notice";
import { SiteHeader } from "@/components/site-header";
import { CountryCounts } from "@/app/buscar/country-counts";
import { flagSrc } from "@/lib/card-view";
import { getCountryCounts } from "@/lib/catalog-cache";
import { countLabel, landingMetadata } from "@/lib/landing-meta";
import { therapyPath } from "@/lib/seo-places";
import { summarizeTherapy } from "@/lib/therapy-summary";
import { LandingSkeleton } from "./landing";
import { loadSeoIndex } from "./data";

export const metadata: Metadata = landingMetadata({
  title: "Terapias holísticas",
  description: "Todas las terapias holísticas con terapeutas publicados en Faro Holístico. Elegí una y mirá quién la ofrece. Directorio gratuito y sin registro.",
  path: "/terapias",
});

async function TherapyList() {
  // In order, not in parallel: loadSeoIndex() calls connection() first, so nothing touches the database during the build.
  // En orden, no en paralelo: loadSeoIndex() llama primero a connection(), así nada toca la base durante el build.
  const index = await loadSeoIndex();
  const countryCounts = await getCountryCounts();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        {/* Same flags and totals as the search page: general information, fixed numbers (same component). */}
        {/* Mismas banderas y totales que la página de búsqueda: información general, números fijos (mismo componente). */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h1 className="font-display text-3xl font-semibold leading-tight text-tinta sm:text-4xl">Terapias holísticas</h1>
          <CountryCounts counts={countryCounts} />
        </div>
        <p className="mt-4 max-w-3xl text-tinta">
          Estas son las terapias que hoy tienen terapeutas con perfil publicado. Elegí una para ver quién la ofrece, o usá la{" "}
          <Link className="underline" href="/buscar">búsqueda</Link> para filtrar por país, ciudad y modo de atención.
        </p>
        {index.therapies.length === 0 ? (
          <p className="mt-8 text-apagado">Todavía no hay terapias publicadas. <Link className="underline" href="/buscar">Ir a la búsqueda</Link>.</p>
        ) : (
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {index.therapies.map((therapy) => {
              const summary = summarizeTherapy(therapy.rows);
              return (
                <li key={therapy.id}>
                  {/* The whole card goes to the therapy page (owner decision 22/12/2026): faces are not links, so nobody is at a disadvantage. */}
                  {/* Toda la tarjeta lleva a la página de la terapia (decisión del titular, 22/12/2026): las caras no son enlaces, así nadie queda en desventaja. */}
                  <Link className="flex h-full flex-col rounded-2xl border border-linea bg-superficie p-4 hover:border-acento" href={therapyPath(therapy)}>
                    <span className="font-display text-lg font-semibold text-tinta">{therapy.short}</span>
                    {summary.faces.length > 0 && (
                      <span className="mt-3 flex items-center">
                        <span className="flex -space-x-3">
                          {summary.faces.map((face) => (
                            <span key={face.id} className="rounded-full ring-2 ring-superficie">
                              <Avatar name={face.name} photoPath={face.photoPath} size="sm" />
                            </span>
                          ))}
                        </span>
                        {summary.hiddenPeople > 0 && <span className="ml-2 text-sm text-apagado">+{summary.hiddenPeople}</span>}
                      </span>
                    )}
                    {/* The total is not drawn (the card is shorter and more fit on the screen) but stays as text for screen readers and search engines. */}
                    {/* El total no se dibuja (la tarjeta queda más baja y entran más en pantalla) pero sigue como texto para lectores de pantalla y buscadores. */}
                    <span className="sr-only">{countLabel(therapy.rows.length)}</span>
                    {summary.countries.length > 0 && (
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-tinta">
                        {summary.countries.map((country) => (
                          <span key={country.name} className="inline-flex items-center gap-1.5">
                            {flagSrc(country.iso) ? <CountryFlag iso={country.iso} name={country.name} inline /> : <span>{country.name}</span>}
                            <span className="text-apagado">{country.count}</span>
                          </span>
                        ))}
                        {summary.hiddenCountries > 0 && <span className="text-apagado">+{summary.hiddenCountries}</span>}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <HealthNotice className="mt-10" />
      </main>
    </>
  );
}

export default function TherapiesIndexPage() {
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <TherapyList />
    </Suspense>
  );
}
