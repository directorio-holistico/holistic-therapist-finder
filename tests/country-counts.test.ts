// Published therapists per country: parsing of the view rows and the read that never breaks the search.
// Terapeutas publicados por país: lectura de las filas de la vista y una lectura que nunca rompe la búsqueda.

import { describe, expect, it, vi } from "vitest";
import { loadCountryCounts, parseCountryCounts } from "../src/lib/country-counts";

const rows = [
  { country_id: 2, country_name: "México", country_iso: "mx", therapist_count: 8 },
  { country_id: 1, country_name: "Argentina", country_iso: "AR", therapist_count: 20 },
  { country_id: 3, country_name: "España", country_iso: "ES", therapist_count: 8 },
];

describe("parseCountryCounts", () => {
  it("puts the biggest country first, then orders ties by name, and upper-cases the ISO code", () => {
    expect(parseCountryCounts(rows).map((c) => [c.countryName, c.count, c.countryIso])).toEqual([
      ["Argentina", 20, "AR"],
      ["España", 8, "ES"],
      ["México", 8, "MX"],
    ]);
  });

  it("drops rows that do not fit and never throws", () => {
    const odd = [
      ...rows,
      { country_id: null, country_name: "Sin id", country_iso: "XX", therapist_count: 3 },
      { country_id: 9, country_name: "", country_iso: "ZZ", therapist_count: 3 },
      { country_id: 10, country_name: "Cero", country_iso: "CC", therapist_count: 0 },
      { country_id: 11, country_name: "Texto", country_iso: "TT", therapist_count: "4" },
      "no es una fila",
      null,
    ];
    expect(parseCountryCounts(odd)).toHaveLength(3);
    expect(parseCountryCounts(null)).toEqual([]);
    expect(parseCountryCounts({})).toEqual([]);
  });

  it("keeps a country with no ISO code (it is shown by name)", () => {
    expect(parseCountryCounts([{ country_id: 5, country_name: "Chile", country_iso: null, therapist_count: 2 }])).toEqual([
      { countryId: 5, countryIso: null, countryName: "Chile", count: 2 },
    ]);
  });
});

function fakeClient(result: { data: unknown; error: { message: string } | null }) {
  const limit = vi.fn().mockResolvedValue(result);
  const select = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ select });
  return { client: { from } as never, from, select, limit };
}

describe("loadCountryCounts", () => {
  it("reads only the numbers view, with a limit", async () => {
    const { client, from, select, limit } = fakeClient({ data: rows, error: null });
    const result = await loadCountryCounts(client);
    expect(from).toHaveBeenCalledWith("public_country_counts");
    expect(select).toHaveBeenCalledWith("country_id, country_name, country_iso, therapist_count");
    expect(limit).toHaveBeenCalledWith(300);
    expect(result).toHaveLength(3);
  });

  it("gives an empty list when the read fails, so the search keeps working", async () => {
    const { client } = fakeClient({ data: null, error: { message: "relation does not exist" } });
    expect(await loadCountryCounts(client)).toEqual([]);
  });
});
