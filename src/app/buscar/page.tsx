// Search page. The static shell (title, health notice) is prerendered; everything that depends on the URL or the database
// is inside Suspense and runs per request (Next.js 16 with Cache Components).
// Página de búsqueda. El armazón estático (título, aviso legal) se prerenderiza; lo que depende de la URL o de la base
// va dentro de Suspense y corre por pedido (Next.js 16 con Cache Components).

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCountryCounts, getLocationOptions, getTherapies } from "@/lib/catalog-cache";
import { groupHeading, noLocalResultsMessage, searchGroupTitle, terapeutasCount } from "@/lib/labels";
import { recordUnmetSearch } from "@/lib/rate-limit-server";
import { countChosenPlace, searchProfiles, searchProfilesByName, splitByGroup } from "@/lib/search";
import { PAGE_SIZE, buildSearchHref, locationIdOf, parseSearchQuery } from "@/lib/search-query";
import { HealthNotice } from "@/components/health-notice";
import { SiteHeader } from "@/components/site-header";
import { createAnonClient } from "@/lib/supabase/anon-client";
import { emptySearchActions } from "./empty-actions";
import { CountryCounts } from "./country-counts";
import { EmptyState } from "./empty-state";
import { ProfileCard } from "./profile-card";
import { ProfileRow } from "./profile-row";
import { NameSearch } from "./name-search";
import { SearchForm } from "./search-form";
import { SearchSkeleton } from "./search-skeleton";
import { ViewToggle } from "./view-toggle";

export const metadata: Metadata = {
  title: "Buscar terapeutas",
  description: "Mirá todos los terapeutas holísticos o filtrá por terapia, zona y modo de atención.",
  // Filter page: search engines must not index every combination of filters, but they may follow the profile links on it.
  // It is NOT blocked in robots.txt: a crawler that cannot open the page would never read this "noindex".
  // Página de filtros: los buscadores no deben indexar cada combinación de filtros, pero sí pueden seguir los enlaces a perfiles.
  // NO se bloquea en robots.txt: un rastreador que no puede abrir la página nunca leería este "noindex".
  robots: { index: false, follow: true },
};

type RawParams = Promise<Record<string, string | string[] | undefined>>;

export default function SearchPage({ searchParams }: { searchParams: RawParams }) {
  return (
    <>
    <SiteHeader />
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      {/* Title row: the country counts are general information (fixed totals), so they sit with the title, above the filters, and never read as a breakdown of the results.
          Fila del título: los totales por país son información general (fijos), por eso van con el título, arriba de los filtros, y nunca se leen como desglose de los resultados. */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="font-display text-4xl font-semibold text-tinta">Buscar terapeutas</h1>
        <Suspense fallback={<div className="h-6" aria-hidden="true" />}>
          <CountryCountsLoader />
        </Suspense>
      </div>
      <Suspense fallback={<SearchSkeleton />}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
      <HealthNotice className="mt-10" />
    </main>
    </>
  );
}

// Reads the (cached) counts inside Suspense: a failure or an empty list draws nothing. `connection()` makes it run per request, never at
// build time, so a build needs neither the database nor its keys (the CI builds without them).
// Lee los totales (con caché) dentro de Suspense: una falla o una lista vacía no dibuja nada. `connection()` lo hace correr por pedido y
// nunca al compilar, así el build no necesita la base ni sus claves (el CI compila sin ellas).
async function CountryCountsLoader() {
  await connection();
  return <CountryCounts counts={await getCountryCounts()} />;
}

async function SearchContent({ searchParams }: { searchParams: RawParams }) {
  const parsed = parseSearchQuery(await searchParams);

  // A name search ignores the filters, so their lists are not even read. / La búsqueda por nombre ignora los filtros, así que ni se leen sus listas.
  if (parsed.name !== undefined) {
    return (
      <>
        <div className="mt-4">
          <NameSearch query={parsed} />
        </div>
        <NameResults query={parsed} name={parsed.name} />
      </>
    );
  }

  const [therapies, countries] = await Promise.all([getTherapies(), getLocationOptions(null)]);
  const regions = parsed.countryId !== null ? await getLocationOptions(parsed.countryId) : [];
  // Cities hang under a region, so the city list only exists once a region is chosen.
  // Las ciudades cuelgan de una región, así que la lista de ciudades existe recién con una región elegida.
  const cities = parsed.regionId !== null && regions.some((option) => option.id === parsed.regionId) ? await getLocationOptions(parsed.regionId) : [];

  // Keep only choices that exist; a region that does not belong to the chosen country (or a city to the region) is dropped.
  // Se conservan solo opciones que existen; una región que no es del país elegido (o una ciudad de la región) se descarta.
  const query = {
    ...parsed,
    therapyId: therapies.some((option) => option.id === parsed.therapyId) ? parsed.therapyId : null,
    countryId: countries.some((option) => option.id === parsed.countryId) ? parsed.countryId : null,
    regionId: regions.some((option) => option.id === parsed.regionId) ? parsed.regionId : null,
    cityId: cities.some((option) => option.id === parsed.cityId) ? parsed.cityId : null,
  };
  const locationId = locationIdOf(query);
  // The name of the chosen city, region or country (the most specific wins), for the line that explains an empty place.
  // El nombre de la ciudad, región o país elegido (gana el más específico), para la línea que explica un lugar vacío.
  const zoneName =
    cities.find((option) => option.id === query.cityId)?.name ??
    regions.find((option) => option.id === query.regionId)?.name ??
    countries.find((option) => option.id === query.countryId)?.name ??
    "";

  return (
    <>
      <div className="mt-4">
        <NameSearch query={query} />
      </div>
      <div className="mt-4">
        <SearchForm therapies={therapies} countries={countries} regions={regions} cities={cities} query={query} />
      </div>
      <Results query={query} therapyId={query.therapyId} locationId={locationId} therapyName={therapies.find((o) => o.id === query.therapyId)?.name ?? ""} zoneName={zoneName} />
    </>
  );
}

// Results of a search by name: one list (every result is group 1), no unmet-demand log, and a link back to the filters.
// Resultados de una búsqueda por nombre: una sola lista (todo es grupo 1), sin registro de demanda no cubierta y con un enlace para volver a los filtros.
async function NameResults({ query, name }: { query: ReturnType<typeof parseSearchQuery>; name: string }) {
  const { cards, total } = await searchProfilesByName(createAnonClient(), { name, page: query.page });
  const backHref = query.view === "list" ? "/buscar?vista=lista" : "/buscar";

  if (cards.length === 0) {
    if (query.page === 1) {
      return (
        <EmptyState title="Sin resultados" actions={[{ label: "Ver todos los terapeutas", href: backHref }]}>
          <p>No encontramos terapeutas con ese nombre. Revisá cómo está escrito o probá con menos letras.</p>
        </EmptyState>
      );
    }
    return (
      <section aria-labelledby="results-title" className="mt-8">
        <h2 id="results-title" className="font-display text-2xl font-semibold text-tinta">No hay más resultados</h2>
        <p className="mt-2">
          <Link className="underline" href={buildSearchHref(query, 1)}>Volver a la primera página</Link>
        </p>
      </section>
    );
  }

  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <section aria-labelledby="results-title" className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="results-title" className="font-display text-2xl font-semibold text-tinta">
            {terapeutasCount(total)} con «{name}»
          </h2>
          <p className="mt-1 text-sm">
            <Link className="underline" href={backHref}>Quitar el nombre y volver a los filtros</Link>
          </p>
        </div>
        <ViewToggle query={query} />
      </div>
      {query.view === "list" ? (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {cards.map((card) => (
            <li key={card.profileId}>
              <ProfileRow card={card} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {cards.map((card) => (
            <ProfileCard key={card.profileId} card={card} />
          ))}
        </div>
      )}
      {lastPage > 1 && (
        <nav aria-label="Páginas de resultados" className="mt-8 flex items-center justify-between text-tinta">
          {query.page > 1 ? (
            <Link className="underline" href={buildSearchHref(query, query.page - 1)}>Anterior</Link>
          ) : (
            <span />
          )}
          <span className="text-sm">Página {query.page} de {lastPage}</span>
          {query.page < lastPage ? (
            <Link className="underline" href={buildSearchHref(query, query.page + 1)}>Siguiente</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}

type ResultsProps = {
  query: ReturnType<typeof parseSearchQuery>;
  therapyId: number | null;
  locationId: number | null;
  therapyName: string;
  zoneName: string;
};

async function Results({ query, therapyId, locationId, therapyName, zoneName }: ResultsProps) {
  const client = createAnonClient();
  const { cards, total } = await searchProfiles(client, {
    therapyId,
    locationId,
    serviceMode: query.serviceMode,
    page: query.page,
  });

  if (cards.length === 0) {
    // Only the first page of a search that returns nothing is unmet demand; the database re-checks it.
    // Solo la primera página de una búsqueda sin nada es demanda no cubierta; la base lo vuelve a comprobar.
    if (query.page === 1) {
      // Only a search with a specific therapy and place is unmet demand; with "Todos" there is nothing specific to count.
      // Solo una búsqueda con terapia y lugar concretos es demanda no cubierta; con "Todos" no hay nada concreto que contar.
      if (therapyId !== null && locationId !== null) {
        await recordUnmetSearch({ therapyId, locationId, serviceMode: query.serviceMode });
        return (
          <EmptyState title="Sin resultados" actions={emptySearchActions(query)}>
            <p>
              Todavía no hay terapeutas de {therapyName} para esa zona. Anotamos tu búsqueda, sin datos personales, para saber
              dónde hace falta.
            </p>
          </EmptyState>
        );
      }
      return (
        <EmptyState title="Sin resultados" actions={emptySearchActions(query)}>
          <p>Todavía no hay terapeutas con esos filtros.</p>
        </EmptyState>
      );
    }
    return (
      <section aria-labelledby="results-title" className="mt-8">
        <h2 id="results-title" className="font-display text-2xl font-semibold text-tinta">No hay más resultados</h2>
        <p className="mt-2">
          <Link className="underline" href={buildSearchHref(query, 1)}>Volver a la primera página</Link>
        </p>
      </section>
    );
  }

  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const singlePage = lastPage === 1;
  const zoneChosen = query.regionId !== null || query.cityId !== null;
  // Results are ordered by group, so with no group-1 card on the first page there is none at all. A chosen country counts too: group 1 is
  // every profile of that country, so none means nobody there. / Los resultados vienen ordenados por grupo: sin ninguna tarjeta del grupo 1
  // en la primera página, no hay ninguna. Un país elegido también cuenta: el grupo 1 son todos los perfiles de ese país, así que ninguna es nadie ahí.
  // With several pages the grand total also counts the remote therapists from elsewhere, so with a place chosen the title counts only that place.
  // Con varias páginas el total general cuenta también a quienes atienden a distancia desde otros lados, así que con un lugar elegido el título cuenta solo ese lugar.
  const placeCount = !singlePage && locationId !== null ? await countChosenPlace(client, { therapyId, locationId, serviceMode: query.serviceMode }, query.page === 1 ? cards : undefined) : null;
  const headingText =
    singlePage || placeCount === 0
      ? "Resultados de la búsqueda"
      : placeCount === null
        ? terapeutasCount(total)
        : zoneName === ""
          ? terapeutasCount(placeCount)
          : `${terapeutasCount(placeCount)} en ${zoneName}`;
  const emptyZone = locationId !== null && zoneName !== "" && query.page === 1 && !cards.some((card) => card.group === 1);
  return (
    <section aria-labelledby="results-title" className="mt-8">
      {/* One page: every group shows ITS OWN count and the total is not repeated (it was confusing: "2" above, "1" below).
          Several pages: a group may continue on the next page, so the heading shows the grand total instead.
          Una página: cada grupo muestra SU cantidad y no se repite el total (confundía: "2" arriba, "1" abajo).
          Varias páginas: un grupo puede seguir en la siguiente, así que el título muestra el total general. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="results-title" className={singlePage || placeCount === 0 ? "sr-only" : "font-display text-2xl font-semibold text-tinta"}>
          {headingText}
        </h2>
        <ViewToggle query={query} />
      </div>
      {emptyZone && (
        <p role="status" className="mt-4 rounded-lg border border-aviso-borde bg-aviso-fondo p-3 text-aviso-texto">
          {noLocalResultsMessage(zoneName, therapyName)}
        </p>
      )}
      {splitByGroup(cards).map((group) => (
        <div key={group.group} className="mt-6">
          <h3 className="mb-3 text-base font-semibold text-tinta">
            {singlePage ? groupHeading(searchGroupTitle(group.group, zoneChosen), group.cards.length) : searchGroupTitle(group.group, zoneChosen)}
          </h3>
          {query.view === "list" ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {group.cards.map((card) => (
                <li key={card.profileId}>
                  <ProfileRow card={card} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {group.cards.map((card) => (
                <ProfileCard key={card.profileId} card={card} />
              ))}
            </div>
          )}
        </div>
      ))}
      {lastPage > 1 && (
        <nav aria-label="Páginas de resultados" className="mt-8 flex items-center justify-between text-tinta">
          {query.page > 1 ? (
            <Link className="underline" href={buildSearchHref(query, query.page - 1)}>Anterior</Link>
          ) : (
            <span />
          )}
          <span className="text-sm">Página {query.page} de {lastPage}</span>
          {query.page < lastPage ? (
            <Link className="underline" href={buildSearchHref(query, query.page + 1)}>Siguiente</Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}
