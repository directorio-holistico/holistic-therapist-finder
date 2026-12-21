// Turns a name into a URL piece: no accents, lowercase, words joined by "-". PURE code: no database.
// "Registros akáshicos" -> "registros-akashicos". The name stays in the database; the slug is only computed (ADR-0005).
// Convierte un nombre en una pieza de URL: sin tildes, en minúsculas, palabras unidas con "-". Código PURO: sin base.
// "Registros akáshicos" -> "registros-akashicos". El nombre queda en la base; el slug solo se calcula (ADR-0005).

const MAX_SLUG_LENGTH = 60;

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");
}
