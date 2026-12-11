"use server";

// Tells the therapist, BEFORE sending, which words of her texts usually get a profile rejected. It only reads: nothing is saved and nothing
// is blocked (the restricted terms only FLAG a revision; the person can still send it). The comparison is the database function
// find_restricted_terms (needs a login, refuses texts over 5000 characters). If anything fails the page sends as it always did.
// Le dice a la terapeuta, ANTES de enviar, qué palabras de sus textos suelen hacer rechazar un perfil. Solo lee: no guarda ni bloquea nada (los
// términos restringidos solo MARCAN una revisión; la persona igual puede enviarla). La comparación es la función de la base
// find_restricted_terms (exige sesión, rechaza textos de más de 5000 caracteres). Si algo falla, la pantalla envía como siempre.

import { isCheckedField, MAX_CHECKED_TEXTS, MAX_TEXT_LENGTH, type CheckedText, type FlaggedField } from "@/lib/restricted-check";
import { createServerSupabase } from "@/lib/supabase/server-client";

export type CheckTermsResult = { status: "ok"; flagged: FlaggedField[] } | { status: "error" };

export async function checkRestrictedTerms(texts: CheckedText[]): Promise<CheckTermsResult> {
  // the input comes from the browser: it is validated here, never trusted / la entrada viene del navegador: se valida acá, nunca se confía
  if (!Array.isArray(texts) || texts.length > MAX_CHECKED_TEXTS) return { status: "error" };
  for (const item of texts) {
    if (typeof item?.field !== "string" || typeof item.text !== "string" || !isCheckedField(item.field) || item.text.length > MAX_TEXT_LENGTH) {
      return { status: "error" };
    }
  }

  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "error" };

  const results = await Promise.all(texts.map((item) => supabase.rpc("find_restricted_terms", { p_text: item.text })));
  const flagged: FlaggedField[] = [];
  for (const [position, result] of results.entries()) {
    const field = texts[position]?.field;
    if (field === undefined) continue;
    if (result.error) {
      // the text itself is never logged (it is the person's writing) / el texto nunca se registra (es lo que escribió la persona)
      console.error(`find_restricted_terms failed / falló find_restricted_terms: ${result.error.code ?? "unknown"}`);
      return { status: "error" };
    }
    const terms = Array.isArray(result.data) ? result.data.filter((term): term is string => typeof term === "string") : [];
    if (terms.length > 0) flagged.push({ field, terms });
  }
  return { status: "ok", flagged };
}
