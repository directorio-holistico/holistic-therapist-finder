// Title, description and canonical address of the therapy and place pages. PURE code.
// Título, descripción y dirección canónica de las páginas de terapia y lugar. Código PURO.

import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const LANDING_NOT_FOUND: Metadata = { title: "Página no encontrada", robots: { index: false } };

export function countLabel(count: number): string {
  return count === 1 ? "1 terapeuta" : `${count} terapeutas`;
}

export function landingMetadata(input: { title: string; description: string; path: string }): Metadata {
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: { type: "website", siteName: SITE_NAME, title: input.title, description: input.description, url: `${SITE_URL}${input.path}` },
    twitter: { card: "summary", title: input.title, description: input.description },
  };
}

// "Reiki en Argentina" / "Reiki en Córdoba, Argentina". / Sin lugar: solo la terapia.
export function landingTitle(therapy: string, place?: string): string {
  return place ? `${therapy} en ${place}` : `${therapy}: terapeutas`;
}

export function landingDescription(therapy: string, count: number, place?: string): string {
  const where = place ? ` en ${place}` : "";
  return `Terapeutas de ${therapy}${where}: ${countLabel(count)} con perfil publicado. Mirá su modalidad y cómo contactarlos. Directorio gratuito y sin registro.`;
}
