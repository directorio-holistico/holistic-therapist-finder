// Sitemap and robots: what search engines are told to visit. / Sitemap y robots: qué se le dice a los buscadores que visiten.

import { describe, expect, it, vi } from "vitest";

// The sitemap reads the database and waits for a request; both are replaced here (no network, no request scope).
// El sitemap lee la base y espera un pedido; ambos se reemplazan acá (sin red, sin contexto de pedido).
const db = vi.hoisted(() => ({ result: { data: [] as { profile_id: string | null }[], error: null as { message: string } | null } }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("../src/lib/supabase/anon-client", () => ({
  createAnonClient: () => ({
    from: () => ({ select: () => ({ order: () => ({ range: async () => db.result }) }) }),
  }),
}));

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

  it("leaves out the search page, private areas and profiles (profiles come from the database)", () => {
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

  it("the sitemap file returns the static pages plus one entry per published profile", async () => {
    db.result = { data: [{ profile_id: "p1" }, { profile_id: "p2" }, { profile_id: null }], error: null };
    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([...sitemapUrls(), `${SITE_URL}/terapeuta/p1`, `${SITE_URL}/terapeuta/p2`]);
  });

  it("still answers with the static pages when the database read fails", async () => {
    db.result = { data: [], error: { message: "down" } };
    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual(sitemapUrls());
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
