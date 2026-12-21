// "/terapias/[terapia]/[pais]/[ciudad]": one therapy in one city. Exists with 2 or more therapists; otherwise 404 (ADR-0005).
// "/terapias/[terapia]/[pais]/[ciudad]": una terapia en una ciudad. Existe con 2 o más terapeutas; si no, 404 (ADR-0005).

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { countLabel, LANDING_NOT_FOUND, landingDescription, landingMetadata, landingTitle } from "@/lib/landing-meta";
import { cityPath, countryPath, findCity, findCountry, findTherapy, therapyPath } from "@/lib/seo-places";
import { loadSeoIndex } from "../../../data";
import { Landing, LandingSkeleton } from "../../../landing";

type PageProps = { params: Promise<{ terapia: string; pais: string; ciudad: string }> };

async function resolve({ params }: PageProps) {
  const { terapia, pais, ciudad } = await params;
  const therapy = findTherapy(await loadSeoIndex(), terapia);
  const country = therapy ? findCountry(therapy, pais) : null;
  const city = country ? findCity(country, ciudad) : null;
  return therapy && country && city ? { therapy, country, city } : null;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  try {
    const found = await resolve(props);
    if (!found) return LANDING_NOT_FOUND;
    const { therapy, country, city } = found;
    const place = `${city.name}, ${country.name}`;
    return landingMetadata({
      title: landingTitle(therapy.short, place),
      description: landingDescription(therapy.short, city.rows.length, place),
      path: cityPath(therapy, country, city),
    });
  } catch {
    return { title: "Terapias" };
  }
}

async function Content(props: PageProps) {
  const found = await resolve(props);
  if (!found) notFound();
  const { therapy, country, city } = found;
  return (
    <Landing
      crumbs={[
        { name: "Terapias", path: "/terapias" },
        { name: therapy.short, path: therapyPath(therapy) },
        { name: country.name, path: countryPath(therapy, country) },
        { name: city.name, path: cityPath(therapy, country, city) },
      ]}
      heading={`${therapy.short} en ${city.name}`}
      subtitle={country.name}
      lead={`${countLabel(city.rows.length)} de ${therapy.short} con base en ${city.name}. Algunos atienden también a distancia: lo indica cada perfil.`}
      rows={city.rows}
    />
  );
}

export default function TherapyCityPage({ params }: PageProps) {
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
