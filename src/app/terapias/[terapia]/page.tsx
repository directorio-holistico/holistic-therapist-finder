// "/terapias/[terapia]": one therapy, all its published therapists. Exists with 1 or more therapists; otherwise 404 (ADR-0005).
// "/terapias/[terapia]": una terapia y todos sus terapeutas publicados. Existe con 1 o más terapeutas; si no, 404 (ADR-0005).

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { countLabel, LANDING_NOT_FOUND, landingDescription, landingMetadata, landingTitle } from "@/lib/landing-meta";
import { countryPath, findTherapy, therapyPath } from "@/lib/seo-places";
import { therapyIntro } from "@/lib/therapy-intros";
import { loadSeoIndex } from "../data";
import { Landing, LandingSkeleton } from "../landing";

type PageProps = { params: Promise<{ terapia: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { terapia } = await params;
  try {
    const therapy = findTherapy(await loadSeoIndex(), terapia);
    if (!therapy) return LANDING_NOT_FOUND;
    return landingMetadata({
      title: landingTitle(therapy.short),
      description: landingDescription(therapy.short, therapy.rows.length),
      path: therapyPath(therapy),
    });
  } catch {
    return { title: "Terapias" };
  }
}

async function Content({ params }: PageProps) {
  const { terapia } = await params;
  const therapy = findTherapy(await loadSeoIndex(), terapia);
  if (!therapy) notFound();
  return (
    <Landing
      crumbs={[{ name: "Terapias", path: "/terapias" }, { name: therapy.short, path: therapyPath(therapy) }]}
      heading={therapy.short}
      subtitle={therapy.name !== therapy.short ? therapy.name : undefined}
      lead={`${countLabel(therapy.rows.length)} de ${therapy.short} con perfil publicado en Faro Holístico. Cada perfil muestra la modalidad de atención, los idiomas y cómo contactar.`}
      intro={therapyIntro(therapy)}
      rows={therapy.rows}
      group={{
        title: `${therapy.short} por país`,
        links: therapy.countries.map((country) => ({ href: countryPath(therapy, country), label: country.name, count: country.rows.length })),
      }}
    />
  );
}

export default function TherapyPage({ params }: PageProps) {
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
