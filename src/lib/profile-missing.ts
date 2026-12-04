import { readProfileForm } from "@/lib/profile-form";

// The blocks ("sections") of the profile editor. The first five are required to send the profile; the last one is optional.
// Los bloques ("secciones") del editor de perfil. Los primeros cinco hacen falta para enviar el perfil; el último es opcional.
export const SECTION_IDS = ["datos", "lugar", "terapias", "idiomas", "contacto", "destacar"] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export const REQUIRED_SECTIONS: readonly SectionId[] = ["datos", "lugar", "terapias", "idiomas", "contacto"];

// Which block a form field belongs to (the field names are the ones the validation and the server report). null = unknown field.
// A qué bloque pertenece un campo del formulario (los nombres son los que informan la validación y el servidor). null = campo desconocido.
export function sectionOfField(field: string): SectionId | null {
  if (field === "displayName") return "datos";
  if (["countryId", "regionId", "cityId", "cityName", "cityMissing", "zone"].includes(field)) return "lugar";
  if (field === "languages") return "idiomas";
  if (["phone", "phoneWhatsapp", "email", "website", "instagram", "facebook", "tiktok", "youtube", "contact"].includes(field)) return "contacto";
  if (["headline", "about", "practiceStartYear", "photo", "photoNew", "photoRemove"].includes(field)) return "destacar";
  if (field === "therapies" || field === "suggestedTherapy" || field === "currencyOwn" || field === "currencyOther" || /^(therapyId|description|minutes|rateOwn|rateOther|serviceModes|sessionFormats)_\d+$/.test(field)) return "terapias";
  return null;
}

export type MissingBySection = { sections: Record<SectionId, string[]>; other: string[] };

// What still blocks sending the profile, by block and in the person's words. It reuses the real validation (readProfileForm), so it can
// never disagree with what the server accepts. Everything optional (photo, "about me", rates...) only appears if it was filled in wrongly.
// Qué falta todavía para poder enviar el perfil, por bloque y en palabras de la persona. Reusa la validación real (readProfileForm), así
// que nunca contradice lo que acepta el servidor. Lo opcional (foto, "sobre mí", tarifas...) solo aparece si se completó mal.
export function missingBySection(formData: FormData, maxYear: number, currencyMinorUnits: ReadonlyMap<number, number> = new Map()): MissingBySection {
  const sections: Record<SectionId, string[]> = { datos: [], lugar: [], terapias: [], idiomas: [], contacto: [], destacar: [] };
  const other: string[] = [];
  const result = readProfileForm(formData, maxYear, currencyMinorUnits);
  if (result.success) return { sections, other };
  for (const issue of result.error.issues) {
    const section = sectionOfField(String(issue.path[0] ?? ""));
    const list = section === null ? other : sections[section];
    if (!list.includes(issue.message)) list.push(issue.message);
  }
  return { sections, other };
}

// All the messages together; an empty list = ready to send. / Todos los mensajes juntos; lista vacía = listo para enviar.
export function missingForSubmit(formData: FormData, maxYear: number, currencyMinorUnits: ReadonlyMap<number, number> = new Map()): string[] {
  const { sections, other } = missingBySection(formData, maxYear, currencyMinorUnits);
  return [...new Set([...Object.values(sections).flat(), ...other])];
}
