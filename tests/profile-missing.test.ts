import { describe, expect, it } from "vitest";
import { missingBySection, missingForSubmit, REQUIRED_SECTIONS, sectionOfField } from "@/lib/profile-missing";

// The least a therapist must fill in to send the profile. / Lo mínimo que debe completar una terapeuta para enviar el perfil.
function minimalForm(): FormData {
  const form = new FormData();
  form.set("displayName", "Ana Pérez");
  form.set("cityId", "1");
  form.set("therapyId_0", "1");
  form.append("serviceModes_0", "1");
  form.append("sessionFormats_0", "1");
  form.append("languages", "1");
  form.set("phone", "+54 9 298 4000000");
  return form;
}

describe("missingForSubmit", () => {
  it("lists what is missing on an empty form", () => {
    const missing = missingForSubmit(new FormData(), 2026);
    expect(missing.length).toBeGreaterThan(0);
    expect(missing.some((message) => /nombre/i.test(message))).toBe(true);
    expect(missing.some((message) => /ciudad/i.test(message))).toBe(true);
    expect(missing.some((message) => /terapia/i.test(message))).toBe(true);
    expect(missing.some((message) => /idioma/i.test(message))).toBe(true);
    expect(missing.some((message) => /tel[eé]fono/i.test(message))).toBe(true);
  });

  it("is empty with only the required data: no photo, no about me, no rates", () => {
    expect(missingForSubmit(minimalForm(), 2026)).toEqual([]);
  });

  it("still reports an optional field that was filled in wrongly", () => {
    const form = minimalForm();
    form.set("about", "Escribime a ana@mail.com");
    const missing = missingForSubmit(form, 2026);
    expect(missing).toHaveLength(1);
    expect(missing[0]).toMatch(/Sobre mí/);
  });

  it("does not repeat the same message", () => {
    const missing = missingForSubmit(new FormData(), 2026);
    expect(new Set(missing).size).toBe(missing.length);
  });
});

describe("missingBySection", () => {
  it("marks each required block as missing on an empty form and leaves the optional one clean", () => {
    const { sections, other } = missingBySection(new FormData(), 2026);
    for (const id of REQUIRED_SECTIONS) expect(sections[id].length, id).toBeGreaterThan(0);
    expect(sections.destacar).toEqual([]);
    expect(other).toEqual([]);
  });

  it("has every block clean with only the required data", () => {
    const { sections, other } = missingBySection(minimalForm(), 2026);
    expect(Object.values(sections).flat()).toEqual([]);
    expect(other).toEqual([]);
  });

  it("puts a wrongly filled optional field in the optional block, and a missing modality in the therapies block", () => {
    const form = minimalForm();
    form.set("about", "Escribime a ana@mail.com");
    form.delete("serviceModes_0");
    const { sections } = missingBySection(form, 2026);
    expect(sections.destacar).toHaveLength(1);
    expect(sections.terapias).toHaveLength(1);
    expect(sections.datos).toEqual([]);
  });
});

describe("sectionOfField", () => {
  it("maps the form fields to their block", () => {
    expect(sectionOfField("displayName")).toBe("datos");
    expect(sectionOfField("cityId")).toBe("lugar");
    expect(sectionOfField("serviceModes_2")).toBe("terapias");
    expect(sectionOfField("currencyOwn")).toBe("terapias");
    expect(sectionOfField("languages")).toBe("idiomas");
    expect(sectionOfField("instagram")).toBe("contacto");
    expect(sectionOfField("photoNew")).toBe("foto");
    expect(sectionOfField("about")).toBe("destacar");
    expect(sectionOfField("somethingElse")).toBeNull();
  });
});

describe("missingBySection: therapy boxes and photo", () => {
  it("reports the chosen therapy and the problems of each therapy box", () => {
    const form = minimalForm();
    form.delete("serviceModes_0");
    const { slots } = missingBySection(form, 2026);
    expect(slots[0]?.therapyId).toBe(1);
    expect(slots[0]?.issues).toHaveLength(1);
    expect(slots[1]).toEqual({ therapyId: null, issues: [] });
  });

  it("points the first therapy box when no therapy was chosen", () => {
    const { slots } = missingBySection(new FormData(), 2026);
    expect(slots[0]?.therapyId).toBeNull();
    expect(slots[0]?.issues.length).toBeGreaterThan(0);
  });

  it("keeps the photo apart from the other optional fields", () => {
    const form = minimalForm();
    form.set("photoNew", "x".repeat(121));
    form.set("about", "Escribime a ana@mail.com");
    const { sections } = missingBySection(form, 2026);
    expect(sections.foto).toHaveLength(1);
    expect(sections.destacar).toHaveLength(1);
  });
});
