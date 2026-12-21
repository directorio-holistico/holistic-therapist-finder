// Search pieces that need no network: reading the URL, building links, formatting, turning rows into cards.
// Piezas de la búsqueda que no necesitan red: leer la URL, armar enlaces, formatear, convertir filas en tarjetas.

import { describe, expect, it, vi } from "vitest";
import { formatDate, formatMoney } from "../src/lib/format";
import { joinWithY, labelRateAudience, labelServiceMode } from "../src/lib/labels";
import { chosenPlaceTally, orderTherapies, orderTherapyItems, parseRatesFrom, searchProfiles, searchProfilesByName, splitByGroup, toCard, type SearchCard } from "../src/lib/search";
import { MAX_PAGE, PAGE_SIZE, buildSearchHref, filtersKeyOf, filtersKeyOfHref, hrefFromFormValues, locationIdOf, parseSearchQuery, withView } from "../src/lib/search-query";

describe("parseSearchQuery", () => {
  it("reads valid values", () => {
    expect(parseSearchQuery({ therapy: "5", country: "1", region: "7", city: "9", mode: "remote", page: "3" })).toEqual({
      therapyId: 5, countryId: 1, regionId: 7, cityId: 9, serviceMode: "remote", page: 3,
    });
  });

  it("ignores anything invalid instead of failing", () => {
    expect(parseSearchQuery({ therapy: "abc", country: "-4", region: "1.5", mode: "hack", page: "0" })).toEqual({
      therapyId: null, countryId: null, regionId: null, cityId: null, serviceMode: null, page: 1,
    });
    expect(parseSearchQuery({ page: String(MAX_PAGE + 1) }).page).toBe(1);
    expect(parseSearchQuery({ therapy: "99999999999" }).therapyId).toBeNull();
    expect(parseSearchQuery({})).toEqual({ therapyId: null, countryId: null, regionId: null, cityId: null, serviceMode: null, page: 1 });
  });

  it("takes the first value when a parameter is repeated", () => {
    expect(parseSearchQuery({ therapy: ["2", "9"] }).therapyId).toBe(2);
  });

  it("reads the two mode checkboxes: both, none or invalid mean no filter; one means that mode", () => {
    expect(parseSearchQuery({ mode: ["in_person", "remote"] }).serviceMode).toBeNull();
    expect(parseSearchQuery({ mode: ["remote", "in_person", "remote"] }).serviceMode).toBeNull();
    expect(parseSearchQuery({ mode: ["remote", "hack"] }).serviceMode).toBe("remote");
    expect(parseSearchQuery({ mode: ["remote", "remote"] }).serviceMode).toBe("remote");
    expect(parseSearchQuery({ mode: ["x", "y"] }).serviceMode).toBeNull();
    expect(parseSearchQuery({ mode: [] }).serviceMode).toBeNull();
    expect(parseSearchQuery({ mode: "in_person" }).serviceMode).toBe("in_person");
  });

  it("uses the most specific place: city, else region, else country", () => {
    expect(locationIdOf(parseSearchQuery({ country: "1", region: "7", city: "9" }))).toBe(9);
    expect(locationIdOf(parseSearchQuery({ country: "1", region: "7" }))).toBe(7);
    expect(locationIdOf(parseSearchQuery({ country: "1" }))).toBe(1);
    expect(locationIdOf(parseSearchQuery({}))).toBeNull();
  });
});

describe("buildSearchHref", () => {
  it("builds a link with only what is set and omits page 1", () => {
    const query = parseSearchQuery({ therapy: "5", country: "1", mode: "remote" });
    expect(buildSearchHref(query, 1)).toBe("/buscar?therapy=5&country=1&mode=remote");
    expect(buildSearchHref(query, 2)).toBe("/buscar?therapy=5&country=1&mode=remote&page=2");
    expect(buildSearchHref(parseSearchQuery({}), 1)).toBe("/buscar");
  });
});

describe("formatting", () => {
  it("formats a timestamp in Argentina time, not UTC", () => {
    expect(formatDate("2026-11-12T23:30:00+00:00")).toBe("12/11/2026");
    expect(formatDate("2026-11-13T01:00:00+00:00")).toBe("12/11/2026");
    expect(formatDate("2026-11-13T03:00:00+00:00")).toBe("13/11/2026");
  });

  it("gives null for missing or invalid dates", () => {
    expect(formatDate(null)).toBeNull();
    expect(formatDate("nope")).toBeNull();
  });

  it("formats money with the currency code and falls back for an unknown code", () => {
    expect(formatMoney(20000, "ARS")).toMatch(/ARS.*20\.000|20\.000.*ARS/);
    expect(formatMoney(5, "zz")).toBe("5 zz");
  });

  it("shows a code as is when it has no label", () => {
    expect(labelServiceMode("remote")).toBe("A distancia");
    expect(labelServiceMode("hybrid")).toBe("hybrid");
    expect(labelRateAudience("own_country")).toMatch(/Residentes/);
  });
});

describe("rows to cards", () => {
  it("reads the lowest rates, own country first, and ignores odd values", () => {
    expect(parseRatesFrom({ other_countries: { amount: 30, currency: "USD" }, own_country: { amount: "15000.5", currency: "ARS" } })).toEqual([
      { audience: "own_country", amount: 15000.5, currency: "ARS" },
      { audience: "other_countries", amount: 30, currency: "USD" },
    ]);
    expect(parseRatesFrom(null)).toEqual([]);
    expect(parseRatesFrom({ own_country: { amount: "x", currency: "ARS" } })).toEqual([]);
  });

  it("builds a card, tolerating missing optional columns", () => {
    const card = toCard({
      result_group: 2, profile_id: "p1", display_name: "Ana", city_name: null, region_name: "Neuquén", country_name: "Argentina",
      therapy_names: ["Reiki"], rates_current: true, rates_confirmed_at: "2026-11-12T20:00:00+00:00", is_pinned: false,
    });
    expect(card).toMatchObject({ profileId: "p1", group: 2, place: "Neuquén, Argentina", therapies: ["Reiki"], ratesCurrent: true, isPinned: false, rates: [], languages: [] });
  });

  it("carries the country code and name for the flag, normalised", () => {
    const card = toCard({ profile_id: "p", display_name: "Ana", country_iso: " ar ", country_name: "Argentina" });
    expect(card).toMatchObject({ countryIso: "AR", countryName: "Argentina" });
    expect(toCard({ profile_id: "p", display_name: "Ana" })).toMatchObject({ countryIso: null, countryName: null });
  });

  it("skips a row with no id or name", () => {
    expect(toCard({ display_name: "Sin id" })).toBeNull();
    expect(toCard({ profile_id: "x" })).toBeNull();
  });

  it("splits cards into consecutive groups", () => {
    const make = (id: string, group: number): SearchCard => toCard({ profile_id: id, display_name: id, result_group: group }) as SearchCard;
    const groups = splitByGroup([make("a", 1), make("b", 1), make("c", 3)]);
    expect(groups.map((g) => [g.group, g.cards.map((c) => c.profileId)])).toEqual([[1, ["a", "b"]], [3, ["c"]]]);
    expect(splitByGroup([])).toEqual([]);
  });
});

describe("orderTherapyItems (short names)", () => {
  const ids = [1, 2, 3];
  const names = ["Reiki", "LNT® - La Nueva Terapia - Método Schwiderski", "Constelaciones familiares"];
  it("keeps each short name with its therapy, and uses the full name when there is none", () => {
    const items = orderTherapyItems(ids, names, ["Reiki", "LNT®", "Constelaciones familiares"], 2);
    expect(items.map((i) => i.short)).toEqual(["LNT®", "Constelaciones familiares", "Reiki"]);
    expect(items[0]?.name).toBe("LNT® - La Nueva Terapia - Método Schwiderski");
  });
  it("falls back to full names if the short list is missing, empty strings or misaligned", () => {
    expect(orderTherapyItems(ids, names, null).map((i) => i.short)).toEqual(["Constelaciones familiares", "LNT® - La Nueva Terapia - Método Schwiderski", "Reiki"]);
    expect(orderTherapyItems(ids, names, ["", " ", "X"]).map((i) => i.short)).toContain("Reiki");
    expect(orderTherapyItems(ids, names, ["solo uno"]).map((i) => i.short)).toEqual(orderTherapyItems(ids, names, null).map((i) => i.name));
  });
  it("toCard carries them", () => {
    const card = toCard({ profile_id: "p", display_name: "Ana", therapy_ids: ids, therapy_names: names, therapy_short_names: ["Reiki", "LNT®", "Constelaciones familiares"] }, 2);
    expect(card?.therapyShorts[0]).toBe("LNT®");
    expect(card?.therapies[0]).toBe("LNT® - La Nueva Terapia - Método Schwiderski");
  });
});

describe("orderTherapies", () => {
  const ids = [1, 2, 3];
  const names = ["Reiki", "Constelaciones familiares", "LNT® - La Nueva Terapia"];

  it("is alphabetical when no therapy was searched", () => {
    expect(orderTherapies(ids, names)).toEqual(["Constelaciones familiares", "LNT® - La Nueva Terapia", "Reiki"]);
  });

  it("puts the searched therapy first and keeps the rest alphabetical (A B C searching B -> B A C)", () => {
    expect(orderTherapies(ids, names, 1)).toEqual(["Reiki", "Constelaciones familiares", "LNT® - La Nueva Terapia"]);
    expect(orderTherapies(ids, names, 3)).toEqual(["LNT® - La Nueva Terapia", "Constelaciones familiares", "Reiki"]);
  });

  it("keeps the order when the searched therapy is already first or is not on the card", () => {
    expect(orderTherapies(ids, names, 2)).toEqual(["Constelaciones familiares", "LNT® - La Nueva Terapia", "Reiki"]);
    expect(orderTherapies(ids, names, 99)).toEqual(["Constelaciones familiares", "LNT® - La Nueva Terapia", "Reiki"]);
  });

  it("falls back to alphabetical when ids and names are not aligned or are missing", () => {
    expect(orderTherapies([1], names, 1)).toEqual(["Constelaciones familiares", "LNT® - La Nueva Terapia", "Reiki"]);
    expect(orderTherapies(null, null, 1)).toEqual([]);
  });

  it("toCard applies it", () => {
    const card = toCard({ profile_id: "p", display_name: "Ana", therapy_ids: ids, therapy_names: names }, 1);
    expect(card?.therapies[0]).toBe("Reiki");
  });
});

describe("joinWithY", () => {
  it("lowercases every label after the first", () => {
    expect(joinWithY(["Presencial", "A distancia"])).toBe("Presencial y a distancia");
    expect(joinWithY(["Individual", "Grupal"])).toBe("Individual y grupal");
    expect(joinWithY(["Presencial"])).toBe("Presencial");
    expect(joinWithY([])).toBe("");
  });
});

describe("searchProfiles with Todos (null therapy / place)", () => {
  it("sends no therapy and no place to the database when both are Todos", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [], error: null });
    const result = await searchProfiles({ rpc } as never, { therapyId: null, locationId: null, serviceMode: null, page: 1 });
    expect(rpc).toHaveBeenCalledWith("search_profiles", {
      p_therapy_id: undefined,
      p_location_id: undefined,
      p_service_mode: undefined,
      p_limit: PAGE_SIZE,
      p_offset: 0,
    });
    expect(result).toEqual({ cards: [], total: 0 });
  });

  it("keeps the chosen therapy and mode when only the place is Todos", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [], error: null });
    await searchProfiles({ rpc } as never, { therapyId: 24, locationId: null, serviceMode: "remote", page: 3 });
    expect(rpc).toHaveBeenCalledWith("search_profiles", {
      p_therapy_id: 24,
      p_location_id: undefined,
      p_service_mode: "remote",
      p_limit: PAGE_SIZE,
      p_offset: 2 * PAGE_SIZE,
    });
  });
});

describe("hrefFromFormValues (the form updates the search by itself)", () => {
  const values: [string, unknown][] = [["therapy", "5"], ["country", "1"], ["region", "7"], ["city", "9"], ["mode", "remote"]];

  it("keeps every filled field and drops the empty ones", () => {
    expect(hrefFromFormValues([["therapy", ""], ["country", ""], ["mode", ""]], "therapy")).toBe("/buscar");
    expect(hrefFromFormValues(values, "mode")).toBe("/buscar?therapy=5&country=1&region=7&city=9&mode=remote");
  });

  it("clears the levels below the one that changed", () => {
    expect(hrefFromFormValues(values, "country")).toBe("/buscar?therapy=5&country=1&mode=remote");
    expect(hrefFromFormValues(values, "region")).toBe("/buscar?therapy=5&country=1&region=7&mode=remote");
  });

  it("turns the two mode checkboxes into one mode, or none when both or neither are checked", () => {
    expect(hrefFromFormValues([["mode", "in_person"], ["mode", "remote"]], "mode")).toBe("/buscar");
    expect(hrefFromFormValues([], "mode")).toBe("/buscar");
    expect(hrefFromFormValues([["mode", "remote"]], "mode")).toBe("/buscar?mode=remote");
    expect(hrefFromFormValues([["therapy", "5"], ["mode", "in_person"]], "mode")).toBe("/buscar?therapy=5&mode=in_person");
    expect(hrefFromFormValues([["mode", "hack"]], "mode")).toBe("/buscar");
  });

  it("ignores unknown fields and non-text values", () => {
    expect(hrefFromFormValues([["therapy", "5"], ["hack", "1"], ["country", new Blob(["x"])]], "therapy")).toBe("/buscar?therapy=5");
  });
});

describe("chosenPlaceTally", () => {
  const make = (id: string, group: number): SearchCard => toCard({ profile_id: id, display_name: id, result_group: group }) as SearchCard;
  it("counts only group 1 and is done when another group shows up", () => {
    expect(chosenPlaceTally([make("a", 1), make("b", 1), make("c", 3)])).toEqual({ count: 2, done: true });
  });
  it("is done when the page runs out of cards", () => {
    expect(chosenPlaceTally([make("a", 1)])).toEqual({ count: 1, done: true });
    expect(chosenPlaceTally([])).toEqual({ count: 0, done: true });
  });
  it("is not done when a full page is all group 1 (group 1 may continue)", () => {
    const full = Array.from({ length: PAGE_SIZE }, (_, i) => make(`p${i}`, 1));
    expect(chosenPlaceTally(full)).toEqual({ count: PAGE_SIZE, done: false });
  });
});

describe("filtersKeyOf / filtersKeyOfHref", () => {
  it("ignores the page, so changing page never rebuilds the form", () => {
    expect(filtersKeyOf(parseSearchQuery({ country: "3", page: "2" }))).toBe(filtersKeyOf(parseSearchQuery({ country: "3" })));
  });
  it("tells an empty search from a filtered one (the header link goes to /buscar)", () => {
    expect(filtersKeyOf(parseSearchQuery({}))).not.toBe(filtersKeyOf(parseSearchQuery({ country: "3" })));
  });
  it("gives the same text for the address the form pushes and for the query the page then reads", () => {
    const href = hrefFromFormValues([["therapy", "5"], ["country", "3"], ["region", "7"], ["mode", "remote"]], "country");
    expect(filtersKeyOfHref(href)).toBe(filtersKeyOf(parseSearchQuery({ therapy: "5", country: "3", mode: "remote" })));
    expect(filtersKeyOfHref("/buscar")).toBe(filtersKeyOf(parseSearchQuery({})));
  });
});

describe("the list view", () => {
  it("is read from vista=lista and ignored for anything else", () => {
    expect(parseSearchQuery({ vista: "lista" }).view).toBe("list");
    expect(parseSearchQuery({ vista: " lista " }).view).toBe("list");
    expect(parseSearchQuery({ vista: "tarjetas" }).view).toBeUndefined();
    expect(parseSearchQuery({ vista: ["lista", "x"] }).view).toBe("list");
    expect(parseSearchQuery({}).view).toBeUndefined();
  });

  it("travels in every address built from the query, before the page", () => {
    const query = { ...parseSearchQuery({ therapy: "5", country: "1", vista: "lista" }) };
    expect(buildSearchHref(query, 1)).toBe("/buscar?therapy=5&country=1&vista=lista");
    expect(buildSearchHref(query, 3)).toBe("/buscar?therapy=5&country=1&vista=lista&page=3");
    expect(buildSearchHref(parseSearchQuery({ therapy: "5" }), 2)).toBe("/buscar?therapy=5&page=2");
  });

  it("is switched by withView without touching the filters", () => {
    const query = parseSearchQuery({ therapy: "5", country: "1", mode: "remote", page: "4" });
    expect(buildSearchHref(withView(query, true), 1)).toBe("/buscar?therapy=5&country=1&mode=remote&vista=lista");
    expect(buildSearchHref(withView(withView(query, true), false), 1)).toBe("/buscar?therapy=5&country=1&mode=remote");
  });

  it("is kept by the form when a filter changes, and only when it is exactly lista", () => {
    const entries: [string, unknown][] = [["therapy", "5"], ["country", "1"], ["vista", "lista"]];
    expect(hrefFromFormValues(entries, "therapy")).toBe("/buscar?therapy=5&country=1&vista=lista");
    expect(hrefFromFormValues([["country", "1"], ["vista", "otra"]], "country")).toBe("/buscar?country=1");
    expect(hrefFromFormValues([["country", "1"], ["vista", ""]], "country")).toBe("/buscar?country=1");
  });

  it("does not count as a filter, so switching the view never rebuilds the form", () => {
    expect(filtersKeyOf(parseSearchQuery({ therapy: "5", vista: "lista" }))).toBe(filtersKeyOf(parseSearchQuery({ therapy: "5" })));
    expect(filtersKeyOfHref("/buscar?therapy=5&vista=lista")).toBe(filtersKeyOfHref("/buscar?therapy=5"));
  });
});

describe("search by name", () => {
  it("reads the name: trims, collapses spaces, and ignores anything shorter than 2 or longer than 80 characters", () => {
    expect(parseSearchQuery({ q: "  Lucía   Ferrante " }).name).toBe("Lucía Ferrante");
    expect(parseSearchQuery({ q: "ab" }).name).toBe("ab");
    expect(parseSearchQuery({ q: "a" })).not.toHaveProperty("name");
    expect(parseSearchQuery({ q: "   " })).not.toHaveProperty("name");
    expect(parseSearchQuery({ q: "a".repeat(80) }).name).toBe("a".repeat(80));
    expect(parseSearchQuery({ q: "a".repeat(81) })).not.toHaveProperty("name");
    expect(parseSearchQuery({ q: ["Ana", "Beto"] }).name).toBe("Ana");
    expect(parseSearchQuery({})).not.toHaveProperty("name");
  });

  it("keeps the name in the links of the page, the view and the form key", () => {
    const query = parseSearchQuery({ q: "lucía", vista: "lista", page: "2" });
    expect(buildSearchHref(query, 2)).toBe("/buscar?q=luc%C3%ADa&vista=lista&page=2");
    expect(buildSearchHref(withView(query, false), 1)).toBe("/buscar?q=luc%C3%ADa");
    expect(filtersKeyOf(query)).toBe("/buscar?q=luc%C3%ADa");
  });

  it("drops the name when the filters form changes (a name search ignores the filters)", () => {
    expect(hrefFromFormValues([["q", "lucia"], ["therapy", "5"]], "therapy")).toBe("/buscar?therapy=5");
  });

  it("sends the name, the page size and the offset to the database function", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [], error: null });
    const result = await searchProfilesByName({ rpc } as never, { name: "Lucía Ferrante", page: 3 });
    expect(rpc).toHaveBeenCalledWith("search_profiles_by_name", { p_name: "Lucía Ferrante", p_limit: PAGE_SIZE, p_offset: 2 * PAGE_SIZE });
    expect(result).toEqual({ cards: [], total: 0 });
  });

  it("turns the rows into cards and reads the total", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [
        { result_group: 1, total_count: 2, profile_id: "p1", display_name: "Lucía Ferrante", city_name: "Córdoba", country_name: "Argentina", country_iso: "ar", therapy_ids: [1], therapy_names: ["Reiki"] },
        { result_group: 1, total_count: 2, profile_id: "p2", display_name: "Luciano Pérez", region_name: "Mendoza", country_name: "Argentina", therapy_ids: [2], therapy_names: ["Yoga"] },
      ],
      error: null,
    });
    const result = await searchProfilesByName({ rpc } as never, { name: "lucia", page: 1 });
    expect(result.total).toBe(2);
    expect(result.cards.map((card) => card.displayName)).toEqual(["Lucía Ferrante", "Luciano Pérez"]);
    expect(result.cards[0]).toMatchObject({ profileId: "p1", group: 1, place: "Córdoba, Argentina", countryIso: "AR", therapies: ["Reiki"] });
  });

  it("fails with a clear message when the database fails", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { message: "boom" } });
    await expect(searchProfilesByName({ rpc } as never, { name: "lucia", page: 1 })).rejects.toThrow(/La búsqueda por nombre falló: boom/);
  });
});
