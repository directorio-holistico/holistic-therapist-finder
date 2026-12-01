// The next steps offered by an empty search. / Los pasos que ofrece una búsqueda vacía.

import { describe, expect, it } from "vitest";
import { emptySearchActions } from "../src/app/buscar/empty-actions";
import type { SearchQuery } from "../src/lib/search-query";

const base: SearchQuery = { therapyId: null, countryId: null, regionId: null, cityId: null, serviceMode: null, page: 1 };

describe("emptySearchActions", () => {
  it("offers every therapist when there is no filter to loosen", () => {
    expect(emptySearchActions(base)).toEqual([{ label: "Ver todos los terapeutas", href: "/buscar" }]);
  });

  it("widens the place one level at a time, first", () => {
    expect(emptySearchActions({ ...base, therapyId: 5, countryId: 1, regionId: 7, cityId: 9 })[0]).toEqual({
      label: "Ver toda la región",
      href: "/buscar?therapy=5&country=1&region=7",
    });
    expect(emptySearchActions({ ...base, countryId: 1, regionId: 7 })[0]).toEqual({ label: "Ver todo el país", href: "/buscar?country=1" });
    expect(emptySearchActions({ ...base, countryId: 1 })[0]).toEqual({ label: "Ver todos los países", href: "/buscar" });
  });

  it("offers every mode when one is chosen, and never more than two actions", () => {
    const actions = emptySearchActions({ ...base, therapyId: 5, countryId: 1, serviceMode: "in_person" });
    expect(actions).toHaveLength(2);
    expect(actions[1]).toEqual({ label: "Incluir todas las modalidades", href: "/buscar?therapy=5&country=1" });
  });

  it("offers other therapies when only a therapy is chosen", () => {
    expect(emptySearchActions({ ...base, therapyId: 5 })).toEqual([{ label: "Ver otras terapias", href: "/buscar" }]);
  });

  it("keeps the list view in the addresses it offers", () => {
    const actions = emptySearchActions({ ...base, therapyId: 5, countryId: 1, view: "list" });
    expect(actions[0]).toEqual({ label: "Ver todos los países", href: "/buscar?therapy=5&vista=lista" });
  });
});
