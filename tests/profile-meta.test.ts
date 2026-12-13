// Public profile address and share preview: what is shown, what is cut, and what is never included.
// Dirección del perfil público y vista previa al compartir: qué se muestra, qué se corta y qué nunca se incluye.

import { describe, expect, it } from "vitest";
import { toProfileDetail, type DetailRow } from "../src/lib/profile-detail";
import { MAX_PREVIEW_DESCRIPTION, profileDescription, profileMetadata, profilePath, profileUrl } from "../src/lib/profile-meta";

const ID = "20000000-0000-0000-0000-0000000029a1";
const SUPABASE = "https://abc.supabase.co";

const row: DetailRow = {
  profile_id: ID,
  display_name: "Lucía Ferrante",
  headline: "Sesiones de Reiki y acompañamiento",
  about: "TEXTO-SOBRE-MI-PRIVADO",
  city_name: "Cinco Saltos",
  region_name: "Río Negro",
  country_name: "Argentina",
  photo_path: `${ID}/avatar.jpg`,
  website: "https://www.lucia.example/",
  therapies_detail: [
    { therapy_id: 1, name: "Reiki", session_minutes: null, service_modes: ["remote"], session_formats: ["individual"], rates: [] },
    { therapy_id: 2, name: "Counseling", session_minutes: 60, service_modes: ["in_person"], session_formats: ["individual"], rates: [] },
  ],
};

function detail(overrides: Partial<DetailRow> = {}) {
  const result = toProfileDetail({ ...row, ...overrides });
  if (!result) throw new Error("detail is null");
  return result;
}

describe("profilePath / profileUrl", () => {
  it("builds the public path and the full address on the production site", () => {
    expect(profilePath(ID)).toBe(`/terapeuta/${ID}`);
    expect(profileUrl(ID)).toBe(`https://faroholistico.com/terapeuta/${ID}`);
  });
});

describe("profileDescription", () => {
  it("joins headline, therapies (alphabetical, as the page shows them) and place", () => {
    expect(profileDescription(detail())).toBe("Sesiones de Reiki y acompañamiento Terapias: Counseling, Reiki. Cinco Saltos, Río Negro, Argentina.");
  });

  it("works without a headline, without therapies or without a place", () => {
    expect(profileDescription(detail({ headline: null }))).toBe("Terapias: Counseling, Reiki. Cinco Saltos, Río Negro, Argentina.");
    expect(profileDescription(detail({ therapies_detail: [], country_name: null, region_name: null, city_name: null }))).toBe("Sesiones de Reiki y acompañamiento");
    expect(profileDescription(detail({ headline: null, therapies_detail: [], country_name: null, region_name: null, city_name: null }))).toBe("");
  });

  it("cuts a long text at the limit with an ellipsis and never splits an emoji", () => {
    const text = profileDescription(detail({ headline: "✨".repeat(300) }));
    expect(Array.from(text)).toHaveLength(MAX_PREVIEW_DESCRIPTION);
    expect(text.endsWith("…")).toBe(true);
    expect(text).not.toContain("�");
  });
});

describe("profileMetadata", () => {
  it("gives title, description, canonical address and the photo for Open Graph and Twitter", () => {
    const meta = profileMetadata(detail(), SUPABASE);
    expect(meta.title).toBe("Lucía Ferrante");
    expect(meta.alternates?.canonical).toBe(`/terapeuta/${ID}`);
    expect(meta.openGraph?.title).toBe("Lucía Ferrante | Faro Holístico");
    const photo = `${SUPABASE}/storage/v1/object/public/profile-photos-public/${ID}/avatar.jpg`;
    expect(meta.openGraph).toMatchObject({ images: [{ url: photo }] });
    expect(meta.twitter).toMatchObject({ card: "summary", images: [photo] });
  });

  it("leaves out the image when there is no photo or the path is not valid", () => {
    for (const photo_path of [null, "../otro/foto.jpg", "no-es-un-uuid/foto.jpg"]) {
      const meta = profileMetadata(detail({ photo_path }), SUPABASE);
      expect(meta.openGraph).not.toHaveProperty("images");
      expect(meta.twitter).not.toHaveProperty("images");
    }
  });

  it("never carries the about-me text, the website or any contact data", () => {
    const text = JSON.stringify(profileMetadata(detail(), SUPABASE));
    expect(text).not.toContain("TEXTO-SOBRE-MI-PRIVADO");
    expect(text).not.toContain("lucia.example");
  });
});
