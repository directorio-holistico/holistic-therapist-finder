import { describe, expect, it } from "vitest";
import { groupHeading, labelRateAudience, labelRateAudienceFor, noLocalResultsMessage, searchGroupTitle, terapeutasCount } from "@/lib/labels";

describe("labelRateAudienceFor (public profile) / etiqueta de tarifa (perfil público)", () => {
  it("names the therapist's country / nombra el país del terapeuta", () => {
    expect(labelRateAudienceFor("own_country", "Argentina")).toBe("Residentes en Argentina");
    expect(labelRateAudienceFor("own_country", "  México ")).toBe("Residentes en México");
  });
  it("falls back to a short text without a country / sin país usa un texto corto", () => {
    expect(labelRateAudienceFor("own_country", null)).toBe("Residentes en el país");
    expect(labelRateAudienceFor("own_country", "  ")).toBe("Residentes en el país");
  });
  it("leaves the other audiences and the long editor label as they are / deja igual las otras y la etiqueta larga del editor", () => {
    expect(labelRateAudienceFor("other_countries", "Argentina")).toBe("Desde otros países");
    expect(labelRateAudienceFor("algo_nuevo", "Argentina")).toBe("algo_nuevo");
    expect(labelRateAudience("own_country")).toBe("Residentes en el país del terapeuta");
  });
});

describe("searchGroupTitle", () => {
  it("says \"En tu zona\" only when a region or a city was chosen / dice \"En tu zona\" solo si se eligió región o ciudad", () => {
    expect(searchGroupTitle(1, true)).toBe("En tu zona");
    expect(searchGroupTitle(1, false)).toBe("Resultados");
  });
  it("leaves the remote groups as they are / deja igual los grupos a distancia", () => {
    expect(searchGroupTitle(2, false)).toBe("Atienden a distancia en tu país");
    expect(searchGroupTitle(3, true)).toBe("Atienden a distancia desde otros países");
  });
  it("an unknown group has no title / un grupo desconocido no tiene título", () => {
    expect(searchGroupTitle(9, true)).toBe("");
  });
});

describe("counts in the group headings / cantidades en los títulos de grupo", () => {
  it("uses singular and plural / singular y plural", () => {
    expect(terapeutasCount(1)).toBe("1 terapeuta");
    expect(terapeutasCount(2)).toBe("2 terapeutas");
    expect(terapeutasCount(0)).toBe("0 terapeutas");
  });
  it("puts the count right after the title / pone la cantidad pegada al título", () => {
    expect(groupHeading("En tu zona", 1)).toBe("En tu zona · 1 terapeuta");
    expect(groupHeading("Atienden a distancia en tu país", 3)).toBe("Atienden a distancia en tu país · 3 terapeutas");
    expect(groupHeading("", 2)).toBe("2 terapeutas");
  });
});

describe("noLocalResultsMessage / aviso de zona sin terapeutas", () => {
  it("names the zone, and the therapy when one was chosen / nombra la zona, y la terapia si se eligió una", () => {
    expect(noLocalResultsMessage("Canarias", "")).toBe("Todavía no hay terapeutas en Canarias. Te mostramos a quienes atienden a distancia.");
    expect(noLocalResultsMessage(" La Orotava ", " Reiki ")).toBe("Todavía no hay terapeutas de Reiki en La Orotava. Te mostramos a quienes atienden a distancia.");
  });
});
