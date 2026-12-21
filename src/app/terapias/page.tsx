// "/terapias": the list of therapies that have published therapists. It is also the way in for search engines and visitors to each therapy page.
// "/terapias": la lista de terapias que tienen terapeutas publicados. Es también la entrada de buscadores y visitantes a cada página de terapia.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HealthNotice } from "@/components/health-notice";
import { SiteHeader } from "@/components/site-header";
import { countLabel, landingMetadata } from "@/lib/landing-meta";
import { therapyPath } from "@/lib/seo-places";
import { LandingSkeleton } from "./landing";
import { loadSeoIndex } from "./data";

export const metadata: Metadata = landingMetadata({
  title: "Terapias holísticas",
  description: "Todas las terapias holísticas con terapeutas publicados en Faro Holístico. Elegí una y mirá quién la ofrece. Directorio gratuito y sin registro.",
  path: "/terapias",
});

async function TherapyList() {
  const index = await loadSeoIndex();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="font-display text-3xl font-semibold leading-tight text-tinta sm:text-4xl">Terapias holísticas</h1>
        <p className="mt-4 max-w-3xl text-tinta">
          Estas son las terapias que hoy tienen terapeutas con perfil publicado. Elegí una para ver quién la ofrece, o usá la{" "}
          <Link className="underline" href="/buscar">búsqueda</Link> para filtrar por país, ciudad y modo de atención.
        </p>
        {index.therapies.length === 0 ? (
          <p className="mt-8 text-apagado">Todavía no hay terapias publicadas. <Link className="underline" href="/buscar">Ir a la búsqueda</Link>.</p>
        ) : (
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {index.therapies.map((therapy) => (
              <li key={therapy.id}>
                <Link className="flex h-full flex-col rounded-2xl border border-linea bg-superficie p-4 hover:border-acento" href={therapyPath(therapy)}>
                  <span className="font-display text-lg font-semibold text-tinta">{therapy.short}</span>
                  <span className="mt-1 text-sm text-apagado">{countLabel(therapy.rows.length)}</span>
                </Link>
              </li>
            ))}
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
