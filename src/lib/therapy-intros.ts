// Introductory text of each therapy, written by the site and reviewed by the owner before publishing (decision 21/12/2026).
// INFORMATIVE tone: what the practice is. Never promises cures, results or treatment of illnesses (see the moderation criteria).
// Key = slug of the short name (or of the full name). A therapy without text shows only the generic sentence of the page.
// Texto de introducción de cada terapia, escrito por el sitio y revisado por el titular antes de publicar (decisión 21/12/2026).
// Tono INFORMATIVO: qué es la práctica. Nunca promete curas, resultados ni tratamiento de enfermedades (ver los criterios de moderación).
// Clave = slug del nombre corto (o del nombre completo). Una terapia sin texto muestra solo la frase genérica de la página.

import { slugify } from "@/lib/slug";

export const THERAPY_INTROS: Readonly<Record<string, string>> = {};

export function therapyIntro(therapy: { name: string; short: string }): string | null {
  const candidates = [slugify(therapy.short), slugify(therapy.name), slugify(therapy.name.split(" / ")[0] ?? therapy.name)];
  for (const key of candidates) {
    const text = THERAPY_INTROS[key];
    if (text) return text;
  }
  return null;
}
