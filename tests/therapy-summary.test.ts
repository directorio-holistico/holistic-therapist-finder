// Faces and countries on the therapy cards of "/terapias". Pure code, no database.
// Caras y países en las tarjetas de terapias de "/terapias". Código puro, sin base.

import { describe, expect, it } from "vitest";
import type { PlaceRow } from "@/lib/seo-places";
import { summarizeTherapy } from "@/lib/therapy-summary";

function row(id: string, extra: Partial<PlaceRow> = {}): PlaceRow {
  return { profile_id: id, display_name: `Persona ${id}`, photo_path: null, country_name: "Argentina", country_iso: "ar", ...extra } as PlaceRow;
}

describe("summarizeTherapy", () => {
  it("shows up to 6 faces, people with a photo first and then the ones without, each group in the order received", () => {
    const rows = [row("a"), row("b", { photo_path: "b.webp" }), row("c"), row("d", { photo_path: "d.webp" }), row("e", { photo_path: "e.webp" }), row("f"), row("g", { photo_path: "g.webp" }), row("h")];
    const summary = summarizeTherapy(rows);
    expect(summary.faces.map((f) => f.id)).toEqual(["b", "d", "e", "g", "a", "c"]);
    expect(summary.faces.map((f) => f.photoPath === null)).toEqual([false, false, false, false, true, true]);
    expect(summary.hiddenPeople).toBe(2);
  });

  it("fills the free places with people without a photo, who show their initials", () => {
    const summary = summarizeTherapy([row("a"), row("b", { photo_path: "b.webp" }), row("c")]);
    expect(summary.faces.map((f) => f.id)).toEqual(["b", "a", "c"]);
    expect(summary.hiddenPeople).toBe(0);
  });

  it("never lets people without a photo take the place of one with a photo", () => {
    const rows = [row("a"), row("b"), row("c"), row("d"), row("e"), row("f"), row("g", { photo_path: "g.webp" })];
    const summary = summarizeTherapy(rows);
    expect(summary.faces[0]?.id).toBe("g");
    expect(summary.faces).toHaveLength(6);
    expect(summary.hiddenPeople).toBe(1);
  });

  it("ignores blank photo paths as no photo, and skips rows without a name or id", () => {
    const summary = summarizeTherapy([row("a", { photo_path: "  " }), row("b", { photo_path: "b.webp", display_name: " " }), row("c", { photo_path: "c.webp", profile_id: null })]);
    expect(summary.faces).toEqual([{ id: "a", name: "Persona a", photoPath: null }]);
  });

  it("counts therapists per country, most first, then by name, with the iso in capitals", () => {
    const rows = [
      row("a"),
      row("b", { country_name: "España", country_iso: "es" }),
      row("c", { country_name: "Chile", country_iso: "cl" }),
      row("d"),
      row("e", { country_name: "México", country_iso: "mx" }),
      row("f", { country_name: "Chile", country_iso: "cl" }),
    ];
    const summary = summarizeTherapy(rows);
    expect(summary.countries).toEqual([
      { iso: "AR", name: "Argentina", count: 2 },
      { iso: "CL", name: "Chile", count: 2 },
      { iso: "ES", name: "España", count: 1 },
      { iso: "MX", name: "México", count: 1 },
    ]);
    expect(summary.hiddenCountries).toBe(0);
  });

  it("keeps 4 countries and says how many were left out", () => {
    const names = ["Argentina", "Bolivia", "Chile", "Colombia", "Uruguay", "Perú"];
    const summary = summarizeTherapy(names.map((name, i) => row(String(i), { country_name: name, country_iso: null })));
    expect(summary.countries).toHaveLength(4);
    expect(summary.hiddenCountries).toBe(2);
  });

  it("does not count rows without a country, and keeps a country without iso", () => {
    const summary = summarizeTherapy([row("a", { country_name: null }), row("b", { country_name: "Perú", country_iso: null })]);
    expect(summary.countries).toEqual([{ iso: null, name: "Perú", count: 1 }]);
  });

  it("handles an empty list", () => {
    expect(summarizeTherapy([])).toEqual({ faces: [], hiddenPeople: 0, countries: [], hiddenCountries: 0 });
  });
});
