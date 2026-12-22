// Therapy and place pages (ADR-0005): which pages exist and what each one lists. Pure logic, no database.
// Páginas de terapia y lugar (ADR-0005): qué páginas existen y qué lista cada una. Lógica pura, sin base.

import { describe, expect, it } from "vitest";
import { landingDescription, landingTitle } from "@/lib/landing-meta";
import { buildSeoIndex, cityPath, countryPath, findCity, findCountry, findTherapy, type PlaceRow, seoPaths, therapyPath } from "@/lib/seo-places";
import { THERAPY_INTROS, therapyIntro } from "@/lib/therapy-intros";

const REIKI = { id: 1, name: "Reiki", short: "Reiki" };
const YOGA = { id: 2, name: "Yoga", short: "Yoga" };

function row(id: string, therapies: { id: number; name: string; short: string }[], place: { countryId?: number; country?: string; cityId?: number; city?: string } = {}, extra: Partial<PlaceRow> = {}): PlaceRow {
  return {
    profile_id: id,
    display_name: `Persona ${id}`,
    therapy_ids: therapies.map((t) => t.id),
    therapy_names: therapies.map((t) => t.name),
    therapy_short_names: therapies.map((t) => t.short),
    country_id: place.countryId ?? null,
    country_name: place.country ?? null,
    country_iso: null,
    city_id: place.cityId ?? null,
    city_name: place.city ?? null,
    approved_at: "2026-11-01T00:00:00Z",
    ...extra,
  };
}

const AR = { countryId: 10, country: "Argentina" };

describe("buildSeoIndex thresholds", () => {
  it("a therapy page exists with one therapist, and a country page needs two", () => {
    const index = buildSeoIndex([row("a", [REIKI], AR)]);
    expect(index.therapies.map((t) => t.slug)).toEqual(["reiki"]);
    expect(index.therapies[0]?.countries).toEqual([]);
  });

  it("a country page appears with two therapists in the same country", () => {
    const index = buildSeoIndex([row("a", [REIKI], AR), row("b", [REIKI], AR)]);
    const country = index.therapies[0]?.countries[0];
    expect(country?.slug).toBe("argentina");
    expect(country?.rows).toHaveLength(2);
  });

  it("a city page needs two therapists of that therapy in that city (one is not enough)", () => {
    const index = buildSeoIndex([
      row("a", [REIKI], { ...AR, cityId: 100, city: "Córdoba" }),
      row("b", [REIKI], { ...AR, cityId: 100, city: "Córdoba" }),
      row("c", [REIKI], { ...AR, cityId: 101, city: "Salta" }),
    ]);
    const country = index.therapies[0]?.countries[0];
    expect(country?.cities.map((c) => c.slug)).toEqual(["cordoba"]);
    expect(country?.rows).toHaveLength(3);
  });

  it("counts a therapy once per profile and a profile once even if repeated", () => {
    const index = buildSeoIndex([row("a", [REIKI, YOGA], AR), row("a", [REIKI], AR), row("b", [REIKI], AR)]);
    expect(findTherapy(index, "reiki")?.rows).toHaveLength(2);
    expect(findTherapy(index, "yoga")?.rows).toHaveLength(1);
  });

  it("skips rows with no id, with no therapies or with therapy ids and names that do not line up", () => {
    const broken: PlaceRow = { ...row("x", [REIKI], AR), therapy_names: [] };
    const noId: PlaceRow = { ...row("y", [REIKI], AR), profile_id: null };
    const none: PlaceRow = { ...row("z", [REIKI], AR), therapy_ids: [], therapy_names: [], therapy_short_names: [] };
    expect(buildSeoIndex([broken, noId, none]).therapies).toEqual([]);
  });

  it("a therapist with no country still counts for the therapy page but not for places", () => {
    const index = buildSeoIndex([row("a", [REIKI]), row("b", [REIKI])]);
    expect(index.therapies[0]?.rows).toHaveLength(2);
    expect(index.therapies[0]?.countries).toEqual([]);
  });
});

describe("slugs", () => {
  it("uses the short name of the therapy", () => {
    const index = buildSeoIndex([row("a", [{ id: 5, name: "BioDecodificación / Biodescodificación", short: "BioDecodificación" }], AR)]);
    expect(index.therapies[0]?.slug).toBe("biodecodificacion");
  });

  it("when two different therapies give the same slug, both get their id so no URL points to two things", () => {
    const index = buildSeoIndex([
      row("a", [{ id: 7, name: "Yoga", short: "Yoga" }], AR),
      row("b", [{ id: 8, name: "YOGA", short: "YOGA" }], AR),
    ]);
    expect(index.therapies.map((t) => t.slug).sort()).toEqual(["yoga-7", "yoga-8"]);
  });

  it("same city name in two regions of one country does not collide", () => {
    const index = buildSeoIndex([
      row("a", [REIKI], { ...AR, cityId: 1, city: "San José" }),
      row("b", [REIKI], { ...AR, cityId: 1, city: "San José" }),
      row("c", [REIKI], { ...AR, cityId: 2, city: "San Jose" }),
      row("d", [REIKI], { ...AR, cityId: 2, city: "San Jose" }),
    ]);
    expect(index.therapies[0]?.countries[0]?.cities.map((c) => c.slug).sort()).toEqual(["san-jose-1", "san-jose-2"]);
  });

  it("country and city slugs do not depend on the therapy", () => {
    const index = buildSeoIndex([
      row("a", [REIKI, YOGA], { ...AR, cityId: 1, city: "Córdoba" }),
      row("b", [REIKI, YOGA], { ...AR, cityId: 1, city: "Córdoba" }),
    ]);
    const [reiki, yoga] = [findTherapy(index, "reiki"), findTherapy(index, "yoga")];
    expect(reiki?.countries[0]?.slug).toBe(yoga?.countries[0]?.slug);
    expect(reiki?.countries[0]?.cities[0]?.slug).toBe(yoga?.countries[0]?.cities[0]?.slug);
  });
});

describe("order, lookup and paths", () => {
  it("lists the pinned therapist first, then the oldest approval", () => {
    const index = buildSeoIndex([
      row("late", [REIKI], AR, { approved_at: "2026-12-01T00:00:00Z" }),
      row("old", [REIKI], AR, { approved_at: "2026-11-01T00:00:00Z" }),
      row("pinned", [REIKI], AR, { approved_at: "2026-12-10T00:00:00Z", is_pinned: true }),
    ]);
    expect(index.therapies[0]?.rows.map((r) => r.profile_id)).toEqual(["pinned", "old", "late"]);
  });

  // The same order as the search page with a filter (search_profiles ORDER BY): pinned, photo, current prices, oldest approval, id.
  // El mismo orden que la búsqueda con un filtro (ORDER BY de search_profiles): fijado, foto, precios al día, aprobación más antigua, id.
  it("puts therapists with a photo before older ones without it, like the search page", () => {
    const index = buildSeoIndex([
      row("old-no-photo", [REIKI], AR, { approved_at: "2026-11-01T00:00:00Z", photo_path: null }),
      row("new-photo", [REIKI], AR, { approved_at: "2026-12-01T00:00:00Z", photo_path: "a/1.webp" }),
    ]);
    expect(index.therapies[0]?.rows.map((r) => r.profile_id)).toEqual(["new-photo", "old-no-photo"]);
  });

  it("puts current prices before older approvals inside the same photo tier", () => {
    const index = buildSeoIndex([
      row("old-stale", [REIKI], AR, { approved_at: "2026-11-01T00:00:00Z", photo_path: "a/1.webp", rates_current: false }),
      row("new-current", [REIKI], AR, { approved_at: "2026-12-01T00:00:00Z", photo_path: "a/2.webp", rates_current: true }),
    ]);
    expect(index.therapies[0]?.rows.map((r) => r.profile_id)).toEqual(["new-current", "old-stale"]);
  });

  it("keeps the pin above everything, then photo, prices, approval and id in that order", () => {
    const index = buildSeoIndex([
      row("e", [REIKI], AR, { approved_at: "2026-11-01T00:00:00Z" }),
      row("d", [REIKI], AR, { approved_at: "2026-11-01T00:00:00Z" }),
      row("c", [REIKI], AR, { approved_at: "2026-12-01T00:00:00Z", photo_path: "a/3.webp" }),
      row("b", [REIKI], AR, { approved_at: "2026-12-02T00:00:00Z", photo_path: "a/2.webp", rates_current: true }),
      row("a", [REIKI], AR, { approved_at: "2026-12-10T00:00:00Z", is_pinned: true }),
    ]);
    expect(index.therapies[0]?.rows.map((r) => r.profile_id)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("applies the same order inside a country page", () => {
    const index = buildSeoIndex([
      row("old-no-photo", [REIKI], AR, { approved_at: "2026-11-01T00:00:00Z" }),
      row("new-photo", [REIKI], AR, { approved_at: "2026-12-01T00:00:00Z", photo_path: "a/1.webp" }),
    ]);
    expect(index.therapies[0]?.countries[0]?.rows.map((r) => r.profile_id)).toEqual(["new-photo", "old-no-photo"]);
  });

  it("finds pages ignoring letter case and returns null for what does not exist", () => {
    const index = buildSeoIndex([row("a", [REIKI], { ...AR, cityId: 1, city: "Córdoba" }), row("b", [REIKI], { ...AR, cityId: 1, city: "Córdoba" })]);
    const therapy = findTherapy(index, "REIKI");
    expect(therapy).not.toBeNull();
    const country = therapy ? findCountry(therapy, "Argentina") : null;
    expect(country).not.toBeNull();
    expect(country && findCity(country, "cordoba")).not.toBeNull();
    expect(findTherapy(index, "tarot")).toBeNull();
    expect(therapy && findCountry(therapy, "chile")).toBeNull();
    expect(country && findCity(country, "salta")).toBeNull();
  });

  it("builds the paths of the three levels and lists only pages that exist", () => {
    const index = buildSeoIndex([row("a", [REIKI], { ...AR, cityId: 1, city: "Córdoba" }), row("b", [REIKI], { ...AR, cityId: 1, city: "Córdoba" }), row("c", [YOGA], AR)]);
    expect(seoPaths(index)).toEqual(["/terapias/reiki", "/terapias/reiki/argentina", "/terapias/reiki/argentina/cordoba", "/terapias/yoga"]);
    const reiki = findTherapy(index, "reiki");
    const country = reiki?.countries[0];
    const city = country?.cities[0];
    expect(reiki && therapyPath(reiki)).toBe("/terapias/reiki");
    expect(reiki && country && countryPath(reiki, country)).toBe("/terapias/reiki/argentina");
    expect(reiki && country && city && cityPath(reiki, country, city)).toBe("/terapias/reiki/argentina/cordoba");
  });

  it("returns nothing for no rows", () => {
    expect(seoPaths(buildSeoIndex([]))).toEqual([]);
  });
});

describe("titles, descriptions and intros", () => {
  it("builds the title with and without a place", () => {
    expect(landingTitle("Reiki")).toBe("Reiki: terapeutas");
    expect(landingTitle("Reiki", "Córdoba, Argentina")).toBe("Reiki en Córdoba, Argentina");
  });

  it("the description counts therapists and does not promise anything", () => {
    expect(landingDescription("Reiki", 1)).toContain("1 terapeuta con perfil publicado");
    expect(landingDescription("Reiki", 3, "Argentina")).toContain("3 terapeutas");
    expect(landingDescription("Reiki", 3, "Argentina")).toContain("en Argentina");
    expect(landingDescription("Reiki", 3, "Argentina")).not.toMatch(/cura|sana|trata/i);
  });

  it("a therapy without an approved text has no intro, and one with a text finds it by short or full name", () => {
    expect(therapyIntro({ name: "Terapia que no existe", short: "Terapia que no existe" })).toBeNull();
    expect(therapyIntro({ name: "Reiki", short: "Reiki" })).toContain("japonés");
    expect(therapyIntro({ name: "BioDecodificación / Biodescodificación", short: "BioDecodificación" })).not.toBeNull();
  });

  it("no approved text promises a cure or a result (moderation criteria) and every text has a reasonable length", () => {
    const forbidden = /\b(cur[ao]r?|curaci|sanar|sana\b|sanaci|garantiz|elimina)/i;
    for (const [slug, text] of Object.entries(THERAPY_INTROS)) {
      expect(text, slug).not.toMatch(forbidden);
      expect(text.length, slug).toBeGreaterThan(40);
      expect(text.length, slug).toBeLessThan(520);
    }
  });
});
