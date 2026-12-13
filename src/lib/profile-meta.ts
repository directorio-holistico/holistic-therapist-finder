// Address and share preview (title, description, photo) of a public profile. PURE code: no database, nothing is written.
// SECURITY: it uses only what the public page already shows (name, headline, therapy names, place, photo of an APPROVED profile).
// The phone, the mail and the "about me" text are never part of it.
// Dirección y vista previa al compartir (título, descripción, foto) de un perfil público. Código PURO: sin base, no se escribe nada.
// SEGURIDAD: usa solo lo que la página pública ya muestra (nombre, frase, nombres de terapias, lugar, foto de un perfil APROBADO).
// El teléfono, el mail y el texto "sobre mí" nunca forman parte.

import type { Metadata } from "next";
import { photoPublicUrl } from "@/lib/photo";
import type { ProfileDetail } from "@/lib/profile-detail";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const PROFILE_FALLBACK_TITLE = "Perfil del terapeuta";

// Share previews show about two lines; longer text is cut anyway. / Las vistas previas muestran unas dos líneas; el resto se corta igual.
export const MAX_PREVIEW_DESCRIPTION = 200;

// Path and full address of a profile. The full one always uses the production site, so what a therapist copies never points to a test deployment.
// Ruta y dirección completa de un perfil. La completa usa siempre el sitio de producción, así lo que copia el terapeuta nunca apunta a un despliegue de prueba.
export function profilePath(profileId: string): string {
  return `/terapeuta/${profileId}`;
}

export function profileUrl(profileId: string): string {
  return `${SITE_URL}${profilePath(profileId)}`;
}

// Cuts by characters (not bytes) and never in the middle of an emoji. / Corta por caracteres (no bytes) y nunca a la mitad de un emoji.
function cut(text: string, max: number): string {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  return `${chars.slice(0, max - 1).join("").trimEnd()}…`;
}

export function profileDescription(profile: Pick<ProfileDetail, "headline" | "therapies" | "place">): string {
  const names = profile.therapies.map((therapy) => therapy.name.trim()).filter((name) => name !== "");
  const parts = [
    profile.headline?.trim() ?? "",
    names.length > 0 ? `Terapias: ${names.join(", ")}.` : "",
    profile.place.trim() !== "" ? `${profile.place.trim()}.` : "",
  ].filter((part) => part !== "");
  return cut(parts.join(" "), MAX_PREVIEW_DESCRIPTION);
}

export function profileMetadata(profile: ProfileDetail, supabaseUrl: string): Metadata {
  const description = profileDescription(profile);
  const photo = photoPublicUrl(supabaseUrl, profile.photoPath);
  const fullTitle = `${profile.displayName} | ${SITE_NAME}`;
  return {
    // The layout adds " | Faro Holístico" to `title`; Open Graph and Twitter do not use that template, so they get the full text.
    // El layout agrega " | Faro Holístico" a `title`; Open Graph y Twitter no usan esa plantilla, por eso llevan el texto completo.
    title: profile.displayName,
    description,
    alternates: { canonical: profilePath(profile.profileId) },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: profilePath(profile.profileId),
      ...(photo ? { images: [{ url: photo, alt: `Foto de ${profile.displayName}` }] } : {}),
    },
    twitter: {
      card: "summary",
      title: fullTitle,
      description,
      ...(photo ? { images: [photo] } : {}),
    },
  };
}
