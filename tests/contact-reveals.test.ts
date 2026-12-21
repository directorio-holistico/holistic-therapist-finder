// The counter of «Ver contacto» for the therapist: reading the database answer, writing the day by hand, never breaking the page.
// El contador de «Ver contacto» para el terapeuta: lectura de la respuesta de la base, día escrito a mano, sin romper nunca la página.

import { describe, expect, it, vi } from "vitest";
import { formatDay, loadContactRevealStats, parseRevealStats } from "../src/lib/contact-reveals";

describe("parseRevealStats", () => {
  it("reads the one row the database returns", () => {
    expect(parseRevealStats([{ last_30_days: 5, total: 10, since: "2026-09-12" }])).toEqual({ last30Days: 5, total: 10, since: "2026-09-12" });
  });

  it("accepts numbers sent as text (bigint) and a missing date", () => {
    expect(parseRevealStats([{ last_30_days: "0", total: "0", since: null }])).toEqual({ last30Days: 0, total: 0, since: null });
  });

  it("gives null for anything odd instead of failing", () => {
    expect(parseRevealStats(null)).toBeNull();
    expect(parseRevealStats([])).toBeNull();
    expect(parseRevealStats([{ last_30_days: -1, total: 1, since: null }])).toBeNull();
    expect(parseRevealStats([{ last_30_days: 1, total: 1, since: "ayer" }])).toBeNull();
    expect(parseRevealStats([{ last_30_days: "x", total: 1, since: null }])).toBeNull();
  });
});

describe("formatDay", () => {
  it("writes a calendar day as dd/mm/yyyy without turning it into a Date (no one-day shift)", () => {
    expect(formatDay("2026-11-03")).toBe("03/11/2026");
    expect(formatDay("2026-01-31")).toBe("31/01/2026");
  });

  it("gives null for anything that is not YYYY-MM-DD", () => {
    expect(formatDay("2026-11-03T00:00:00Z")).toBeNull();
    expect(formatDay("03/11/2026")).toBeNull();
    expect(formatDay("")).toBeNull();
  });
});

describe("loadContactRevealStats", () => {
  it("calls my_contact_reveals with no arguments (the database decides whose profile)", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [{ last_30_days: 2, total: 4, since: "2026-12-01" }], error: null });
    const stats = await loadContactRevealStats({ rpc } as never);
    expect(rpc).toHaveBeenCalledWith("my_contact_reveals");
    expect(stats).toEqual({ last30Days: 2, total: 4, since: "2026-12-01" });
  });

  it("gives null when the database answers with an error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { code: "42501", message: "no" } });
    expect(await loadContactRevealStats({ rpc } as never)).toBeNull();
    spy.mockRestore();
  });

  it("gives null when the call itself throws", async () => {
    const rpc = vi.fn().mockRejectedValue(new Error("network"));
    expect(await loadContactRevealStats({ rpc } as never)).toBeNull();
  });
});
