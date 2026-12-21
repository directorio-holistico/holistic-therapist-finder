// The counter of «Ver contacto» of the logged-in therapist's own profile, read with their own session through my_contact_reveals.
// El contador de «Ver contacto» del propio perfil del terapeuta ingresado, leído con su sesión a través de my_contact_reveals.

import { z } from "zod";
import type { createServerSupabase } from "@/lib/supabase/server-client";

type ServerSupabase = Awaited<ReturnType<typeof createServerSupabase>>;

// `since` is the oldest day still kept ("YYYY-MM-DD", a calendar day, not a moment): it is written out by hand, never turned into a Date.
// `since` es el día más antiguo que se conserva ("AAAA-MM-DD", un día de calendario, no un instante): se escribe a mano, nunca se convierte en Date.
export type ContactRevealStats = { last30Days: number; total: number; since: string | null };

const count = z.coerce.number().int().nonnegative();
const rowSchema = z.object({
  last_30_days: count,
  total: count,
  since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});

// The database answers with a list of one row. Anything odd gives null ("nothing to show"), never an error page.
// La base responde con una lista de una fila. Cualquier rareza da null ("nada para mostrar"), nunca una página de error.
export function parseRevealStats(data: unknown): ContactRevealStats | null {
  const first: unknown = Array.isArray(data) ? data[0] : data;
  const parsed = rowSchema.safeParse(first);
  return parsed.success ? { last30Days: parsed.data.last_30_days, total: parsed.data.total, since: parsed.data.since } : null;
}

// "2026-11-03" -> "03/11/2026" (same look as the other dates of the site). / "2026-11-03" -> "03/11/2026" (igual que las otras fechas del sitio).
export function formatDay(day: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return null;
  const [, year, month, dayOfMonth] = match;
  return year && month && dayOfMonth ? `${dayOfMonth}/${month}/${year}` : null;
}

// Call it only for someone who has a profile. Reading it must never break the page: any failure means "nothing to show".
// Llamarla solo para quien tiene perfil. Leerlo nunca debe romper la página: cualquier falla significa "nada para mostrar".
export async function loadContactRevealStats(supabase: ServerSupabase): Promise<ContactRevealStats | null> {
  try {
    const result = await supabase.rpc("my_contact_reveals");
    if (result.error) {
      console.error(`my_contact_reveals failed / falló my_contact_reveals: ${result.error.code ?? "unknown"}`);
      return null;
    }
    return parseRevealStats(result.data);
  } catch {
    return null;
  }
}
