// Shared look of the therapy and place pages: breadcrumb, title, short text, links to narrower places, and the cards of the therapists.
// No phone or mail here: contact only comes through the profile (ADR-0003).
// Aspecto compartido de las páginas de terapia y lugar: migas, título, texto breve, enlaces a lugares más acotados y las tarjetas de los terapeutas.
// Sin teléfono ni mail acá: el contacto llega solo desde el perfil (ADR-0003).

import Link from "next/link";
import { ProfileCard } from "@/app/buscar/profile-card";
import { HealthNotice } from "@/components/health-notice";
import { SiteHeader } from "@/components/site-header";
import { countLabel } from "@/lib/landing-meta";
import { type SearchCard, toCard } from "@/lib/search";
import type { PlaceRow } from "@/lib/seo-places";
import { breadcrumbJsonLd, jsonLdString } from "@/lib/seo-schema";

export type Crumb = { name: string; path: string };
export type LinkGroup = { title: string; links: { href: string; label: string; count: number }[] };

type LandingProps = {
  crumbs: readonly Crumb[]; // the last one is the page itself / la última es la propia página
  heading: string;
  subtitle?: string;
  lead?: string;
  intro?: string | null;
  rows: readonly PlaceRow[];
  group?: LinkGroup;
};

export function LandingSkeleton() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <p role="status" className="text-apagado">Cargando…</p>
      </main>
    </>
  );
}

export function Landing({ crumbs, heading, subtitle, lead, intro, rows, group }: LandingProps) {
  const cards = rows.map((row) => toCard(row)).filter((card): card is SearchCard => card !== null);
  const trail: Crumb[] = [{ name: "Inicio", path: "/" }, ...crumbs];
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd(trail)) }} />
        <nav aria-label="Migas de pan" className="mb-4 text-sm text-apagado">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {trail.map((crumb, index) => (
              <li key={crumb.path} className="flex items-center gap-x-2">
                {index > 0 && <span aria-hidden="true">›</span>}
                {index === trail.length - 1 ? (
                  <span aria-current="page" className="text-tinta">{crumb.name}</span>
                ) : (
                  <Link className="underline hover:text-tinta" href={crumb.path}>{crumb.name}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <h1 className="font-display text-3xl font-semibold leading-tight text-tinta sm:text-4xl">{heading}</h1>
        {subtitle && <p className="mt-1 text-apagado">{subtitle}</p>}
        {lead && <p className="mt-4 max-w-3xl text-tinta">{lead}</p>}
        {intro && <p className="mt-3 max-w-3xl text-tinta">{intro}</p>}

        {group && group.links.length > 0 && (
          <section aria-labelledby="landing-group" className="mt-8">
            <h2 id="landing-group" className="font-display text-xl font-semibold text-tinta">{group.title}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link className="inline-block rounded-full bg-superficie px-4 py-2 text-sm text-tinta ring-1 ring-linea hover:ring-acento" href={link.href}>
                    {link.label} <span className="text-apagado">· {countLabel(link.count)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="landing-list" className="mt-8">
          <h2 id="landing-list" className="font-display text-xl font-semibold text-tinta">{countLabel(cards.length)}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <li key={card.profileId} className="flex">
                <ProfileCard card={card} />
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm">
            <Link className="text-apagado underline hover:text-tinta" href="/buscar">Buscar con más filtros (terapia, país, ciudad, modo de atención)</Link>
          </p>
        </section>

        <HealthNotice className="mt-10" />
      </main>
    </>
  );
}
