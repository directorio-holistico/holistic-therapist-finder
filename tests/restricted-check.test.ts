import { describe, expect, it } from "vitest";
import { collectCheckedTexts, fieldLabel, isCheckedField, MAX_CHECKED_TEXTS, MAX_TEXT_LENGTH, withIntent } from "@/lib/restricted-check";

describe("collectCheckedTexts", () => {
  it("takes the headline, about and each therapy description, in form order", () => {
    const form = new FormData();
    form.set("displayName", "Ana Pérez");
    form.set("headline", "Hago sanaciones");
    form.set("about", "Mi trabajo");
    form.set("description_0", "Primera");
    form.set("description_1", "Segunda");
    expect(collectCheckedTexts(form)).toEqual([
      { field: "headline", text: "Hago sanaciones" },
      { field: "about", text: "Mi trabajo" },
      { field: "description_0", text: "Primera" },
      { field: "description_1", text: "Segunda" },
    ]);
  });

  it("ignores every other field and empty or blank texts", () => {
    const form = new FormData();
    form.set("displayName", "sanación");
    form.set("zone", "sanación");
    form.set("suggestedTherapy", "sanación");
    form.set("headline", "   ");
    form.set("about", "");
    form.set("description_0", "  texto  ");
    expect(collectCheckedTexts(form)).toEqual([{ field: "description_0", text: "texto" }]);
  });

  it("ignores files and cuts a text that is too long for the check", () => {
    const form = new FormData();
    form.set("photo", new File(["x"], "foto.png"));
    form.set("about", "a".repeat(MAX_TEXT_LENGTH + 50));
    const [only, ...rest] = collectCheckedTexts(form);
    expect(rest).toEqual([]);
    expect(only?.text).toHaveLength(MAX_TEXT_LENGTH);
  });

  it("never returns more texts than the server accepts", () => {
    const form = new FormData();
    for (let index = 0; index < 20; index += 1) form.set(`description_${index}`, "texto");
    expect(collectCheckedTexts(form)).toHaveLength(MAX_CHECKED_TEXTS);
  });
});

describe("isCheckedField and fieldLabel", () => {
  it("accepts only the three kinds of text the owner chose", () => {
    for (const field of ["headline", "about", "description_0", "description_12"]) expect(isCheckedField(field)).toBe(true);
    for (const field of ["displayName", "zone", "description", "description_", "description_123", "about ", "xheadline"]) expect(isCheckedField(field)).toBe(false);
  });

  it("names each field in the person's words", () => {
    expect(fieldLabel("headline")).toBe("Frase de presentación");
    expect(fieldLabel("about")).toBe("Sobre mí");
    expect(fieldLabel("description_0")).toBe("Descripción de la terapia 1");
    expect(fieldLabel("description_2")).toBe("Descripción de la terapia 3");
  });
});

describe("withIntent", () => {
  it("writes the pressed button into the data, as the server needs it to know it is a send", () => {
    const form = new FormData();
    form.set("headline", "texto");
    expect(withIntent(form, "submit").get("intent")).toBe("submit");
  });

  it("replaces an intent that was already there and keeps the rest", () => {
    const form = new FormData();
    form.set("intent", "save");
    form.set("about", "texto");
    const result = withIntent(form, "submit");
    expect(result.getAll("intent")).toEqual(["submit"]);
    expect(result.get("about")).toBe("texto");
  });

  it("adds nothing when no button is known", () => {
    expect(withIntent(new FormData(), null).has("intent")).toBe(false);
  });
});
