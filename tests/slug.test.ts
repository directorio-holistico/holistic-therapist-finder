import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("removes accents, lowercases and joins words with a dash", () => {
    expect(slugify("Registros akáshicos")).toBe("registros-akashicos");
    expect(slugify("Constelaciones familiares")).toBe("constelaciones-familiares");
    expect(slugify("Cinco Saltos")).toBe("cinco-saltos");
  });

  it("turns ñ into n and drops symbols such as ®", () => {
    expect(slugify("Peñíscola")).toBe("peniscola");
    expect(slugify("LNT®")).toBe("lnt");
  });

  it("writes & as the word y and collapses separators", () => {
    expect(slugify("Meditación & Mindfulness")).toBe("meditacion-y-mindfulness");
    expect(slugify("  Qi   Gong / Qigong ")).toBe("qi-gong-qigong");
  });

  it("gives an empty text when nothing usable is left, and never ends with a dash", () => {
    expect(slugify("¿¡!?")).toBe("");
    expect(slugify("a".repeat(59) + " b")).not.toMatch(/-$/);
    expect(slugify("x".repeat(100)).length).toBeLessThanOrEqual(60);
  });
});
