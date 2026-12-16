import { describe, expect, it } from "vitest";
import { BRAND_NAME } from "@/lib/brand";
import { siteJsonLd } from "@/lib/seo-schema";
import { SITE_NAME, SITE_URL } from "@/lib/site";

describe("home structured data", () => {
  it("names the site, its address and the publisher, nothing more", () => {
    const data = siteJsonLd();
    expect(data["@type"]).toBe("WebSite");
    expect(data.name).toBe(SITE_NAME);
    expect(data.url).toBe(SITE_URL);
    expect(data.publisher).toEqual({ "@type": "Organization", name: BRAND_NAME });
  });

  it("carries no contact data", () => {
    const text = JSON.stringify(siteJsonLd());
    expect(text).not.toMatch(/telephone|email|address|sameAs/i);
  });
});
