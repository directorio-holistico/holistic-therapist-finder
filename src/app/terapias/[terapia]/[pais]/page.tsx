// "/terapias/[terapia]/[pais]": one therapy in one country. Exists with 2 or more therapists; otherwise 404 (ADR-0005).
// "/terapias/[terapia]/[pais]": una terapia en un país. Existe con 2 o más terapeutas; si no, 404 (ADR-0005).

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { countLabel, LANDING_NOT_FOUND, landingDescription, landingMetadata, landingTitle } from "@/lib/landing-meta";
import { cityPath, countryPath, findCountry, findTherapy, therapyPath } from "@/lib/seo-places";
import { loadSeoIndex } from "../../data";
import { Landing, LandingSkeleton } from "../../landing";

type PageProps = { params: Promise<{ terapia: string; pais: string }> };

async function resolve({ params }: PageProps) {
  const { terapia, pais } = await params;
  const therapy = findTherapy(await loadSeoIndex(), terapia);
  const country = therapy ? findCountry(therapy, pais) : null;
  return therapy && country ? { therapy, country } : null;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  try {
    const found = await resolve(props);
    if (!found) return LANDING_NOT_FOUND;
    const { therapy, country } = found;
    return landingMetadata({
      title: landingTitle(therapy.short, country.name),
      description: landingDescription(therapy.short, country.rows.length, country.name),
      path: countryPath(therapy, country),
    });
  } catch {
    return { title: "Terapias" };
  }
}

async function Content(props: PageProps) {
  const found = await resolve(props);
  if (!found) notFound();
  const { therapy, country } = found;
  return (
    <Landing
      crumbs={[
        { name: "Terapias", path: "/terapias" },
        { name: therapy.short, path: therapyPath(therapy) },
        { name: country.name, path: countryPath(therapy, country) },
      ]}
      heading={`${therapy.short} en ${country.name}`}
      lead={`${countLabel(country.rows.length)} de ${therapy.short} con base en ${country.name}. Algunos atienden también a distancia: lo indica cada perfil.`}
      rows={country.rows}
      group={{
        title: `${therapy.short} por ciudad`,
        links: country.cities.map((city) => ({ href: cityPath(therapy, country, city), label: city.name, count: city.rows.length })),
      }}
    />
  );
}

export default function TherapyCountryPage({ params }: PageProps) {
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
