import { describe, expect, it } from "vitest";
import { buttonClass } from "@/components/button-styles";

describe("buttonClass", () => {
  it("every variant is tall enough to tap and shows a focus ring", () => {
    for (const variant of ["primary", "secondary"] as const) {
      const text = buttonClass(variant);
      expect(text).toContain("min-h-11");
      expect(text).toContain("focus-visible:outline-2");
      expect(text).toContain("rounded-full");
    }
  });

  it("primary is filled and secondary has a border", () => {
    expect(buttonClass("primary")).toContain("bg-boton");
    expect(buttonClass("primary")).not.toContain("border-tinta");
    expect(buttonClass("secondary")).toContain("border-tinta");
    expect(buttonClass("secondary")).not.toContain("bg-boton");
  });

  it("compact narrows the sides and extra adds classes without leaving blanks", () => {
    expect(buttonClass("primary")).toContain("px-5");
    expect(buttonClass("primary", { compact: true })).toContain("px-4");
    expect(buttonClass("primary", { compact: true })).not.toContain("px-5");
    const withExtra = buttonClass("secondary", { extra: "whitespace-nowrap" });
    expect(withExtra.endsWith("whitespace-nowrap")).toBe(true);
    expect(withExtra).not.toMatch(/\s{2,}/);
  });
});
