import { readProfileForm } from "@/lib/profile-form";

// What still blocks sending the profile, in the person's words. It reuses the real validation (readProfileForm), so this list can never
// disagree with what the server accepts. An empty list = ready to send. Everything optional (photo, "about me", rates...) never appears here.
// Qué falta todavía para poder enviar el perfil, en palabras de la persona. Reusa la validación real (readProfileForm), así que esta lista
// nunca puede contradecir lo que acepta el servidor. Lista vacía = listo para enviar. Lo opcional (foto, "sobre mí", tarifas...) nunca aparece.
export function missingForSubmit(formData: FormData, maxYear: number, currencyMinorUnits: ReadonlyMap<number, number> = new Map()): string[] {
  const result = readProfileForm(formData, maxYear, currencyMinorUnits);
  if (result.success) return [];
  return [...new Set(result.error.issues.map((issue) => issue.message))];
}
