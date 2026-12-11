// Which texts of the profile editor are checked against the restricted terms BEFORE sending, and how the result is shown. No data is read
// or changed here: the check itself is the database function find_restricted_terms, called from the server (check-terms-action.ts).
// Qué textos del editor del perfil se comparan con los términos restringidos ANTES de enviar, y cómo se muestra el resultado. Acá no se lee ni
// se cambia ningún dato: la comparación la hace la función de la base find_restricted_terms, llamada desde el servidor (check-terms-action.ts).

export type CheckedText = { field: string; text: string };
export type FlaggedField = { field: string; terms: string[] };

// Decision of the site owner (11/12/2026): "Frase de presentación", "Sobre mí" and each "Descripción breve de esta terapia".
// Decisión del dueño del sitio (11/12/2026): "Frase de presentación", "Sobre mí" y cada "Descripción breve de esta terapia".
const FIELD_PATTERN = /^(headline|about|description_\d{1,2})$/;
export const MAX_CHECKED_TEXTS = 12;
// find_restricted_terms refuses texts over 5000 characters (22023); the editor limits are far below that. / find_restricted_terms rechaza más de 5000.
export const MAX_TEXT_LENGTH = 5000;

export function isCheckedField(field: string): boolean {
  return FIELD_PATTERN.test(field);
}

/** The non-empty texts to check, in form order: headline, about, then each therapy description. / Los textos no vacíos a revisar, en el orden del formulario. */
export function collectCheckedTexts(form: FormData): CheckedText[] {
  const found: CheckedText[] = [];
  for (const [name, value] of form.entries()) {
    if (typeof value !== "string" || !isCheckedField(name)) continue;
    const text = value.trim().slice(0, MAX_TEXT_LENGTH);
    if (text !== "") found.push({ field: name, text });
  }
  return found.slice(0, MAX_CHECKED_TEXTS);
}

/** Name of a field in the person's words. / Nombre de un campo en palabras de la persona. */
export function fieldLabel(field: string): string {
  if (field === "headline") return "Frase de presentación";
  if (field === "about") return "Sobre mí";
  const index = /^description_(\d+)$/.exec(field)?.[1];
  return index === undefined ? field : `Descripción de la terapia ${Number(index) + 1}`;
}

/**
 * The form data to send, with the button that was pressed written in by hand. new FormData(form, submitter) leaves the button out when it is
 * disabled, and the send button is disabled while the check runs: without this the server read "no intent" and only saved the draft.
 * Los datos del formulario a enviar, con el botón apretado escrito a mano. new FormData(form, submitter) deja afuera el botón si está
 * deshabilitado, y el botón de enviar se deshabilita mientras corre el chequeo: sin esto el servidor leía "sin intención" y solo guardaba el borrador.
 */
export function withIntent(form: FormData, intent: string | null): FormData {
  if (intent !== null && intent !== "") form.set("intent", intent);
  return form;
}
