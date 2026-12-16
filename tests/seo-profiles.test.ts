import { describe, expect, it } from "vitest";
import { profileSitemapUrls } from "@/lib/seo-paths";
import { SITE_URL } from "@/lib/site";

describe("profile sitemap urls", () => {
  it("builds one absolute url per profile id", () => {
    expect(profileSitemapUrls(["a1", "b2"])).toEqual([`${SITE_URL}/terapeuta/a1`, `${SITE_URL}/terapeuta/b2`]);
  });

  it("drops blank and repeated ids", () => {
    expect(profileSitemapUrls(["a1", " ", "", "a1"])).toEqual([`${SITE_URL}/terapeuta/a1`]);
  });

  it("returns nothing for an empty list", () => {
    expect(profileSitemapUrls([])).toEqual([]);
  });
});
