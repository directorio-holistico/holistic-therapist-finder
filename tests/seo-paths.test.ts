// Sitemap and robots: what search engines are told to visit. / Sitemap y robots: qué se le dice a los buscadores que visiten.

import { describe, expect, it } from "vitest";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { PUBLIC_PAGES } from "../src/lib/legal";
import { sitemapPaths, sitemapUrls } from "../src/lib/seo-paths";
import { SITE_URL } from "../src/lib/site";

describe("sitemap", () => {
  it("lists the home, the legal index and every public legal page", () => {
    const paths = sitemapPaths();
    expect(paths).toContain("/");
    expect(paths).toContain("/legal");
    for (const doc of PUBLIC_PAGES) expect(paths).toContain(`/legal/${doc.slug}`);
  });

  it("leaves out the search page, private areas and profiles (for now)", () => {
    const paths = sitemapPaths();
    expect(paths).not.toContain("/buscar");
    expect(paths.some((path) => path.startsWith("/terapeuta"))).toBe(false);
    expect(paths.some((path) => /^\/(mi-perfil|ingresar|auth|admin|api)/.test(path))).toBe(false);
  });

  it("uses full production addresses, the home without a trailing slash, and no duplicates", () => {
    const urls = sitemapUrls();
    expect(urls).toContain(SITE_URL);
    expect(urls.every((url) => url.startsWith(SITE_URL))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("the sitemap file returns one entry per address", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual(sitemapUrls());
  });
});

describe("robots", () => {
  const result = robots();
  const rules = Array.isArray(result.rules) ? result.rules : [result.rules];

  it("points to the sitemap on the production site", () => {
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it("allows the site and blocks only private areas", () => {
    expect(rules).toEqual([{ userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/ingresar", "/mi-perfil"] }]);
  });

  it("does not block the search page, so its noindex can be read", () => {
    expect(JSON.stringify(rules)).not.toContain("buscar");
  });
});
