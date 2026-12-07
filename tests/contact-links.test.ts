// Links from a revealed contact: only safe shapes become links. / Enlaces de un contacto revelado: solo las formas seguras.
import { describe, expect, it } from "vitest";
import { emailHref, labelContactType, phoneHref, WHATSAPP_GREETING, argentinaNationalToInternational, whatsappHref, withArgentinaMobileNine } from "../src/lib/contact-links";

describe("contact links", () => {
  it("builds a tel: link from a phone", () => {
    expect(phoneHref("+54 298 (400) 0000")).toBe("tel:+542984000000");
    expect(phoneHref("0298 400-0000")).toBe("tel:02984000000");
  });

  it("does not link a phone that is odd or too short or too long", () => {
    for (const value of ["javascript:alert(1)", "12345", "+".concat("1".repeat(20)), "llamar a las 9", ""]) {
      expect(phoneHref(value)).toBeNull();
    }
  });

  it("builds a WhatsApp link only from a number with country code", () => {
    expect(whatsappHref("+54 298 400 0000")).toBe("https://wa.me/5492984000000");
    expect(whatsappHref("298 400 0000")).toBeNull();
    expect(whatsappHref("+54 abc")).toBeNull();
  });

  it("adds the fixed greeting, URL-encoded, and never to an invalid number / agrega el saludo fijo codificado y nunca a un número inválido", () => {
    expect(whatsappHref("+54 298 400 0000", WHATSAPP_GREETING)).toBe(`https://wa.me/5492984000000?text=${encodeURIComponent(WHATSAPP_GREETING)}`);
    expect(whatsappHref("298 400 0000", WHATSAPP_GREETING)).toBeNull();
    expect(WHATSAPP_GREETING).not.toMatch(/[0-9@]|https?:/);
  });

  it("builds a mailto: link only from a plain address", () => {
    expect(emailHref("ana@example.com")).toBe("mailto:ana@example.com");
    for (const value of ["ana@", "a b@example.com", "ana@example.com?cc=x y", 'a"@example.com', "<x>@example.com"]) {
      expect(emailHref(value)).toBeNull();
    }
  });

  it("labels the contact types", () => {
    expect(labelContactType("phone")).toBe("Teléfono");
    expect(labelContactType("email")).toBe("Mail");
    expect(labelContactType("otro")).toBe("otro");
  });
});

describe("Argentine mobile 9 / el 9 de los celulares de Argentina", () => {
  it("adds the 9 to the WhatsApp link only when it is missing", () => {
    expect(whatsappHref("+54 351 759 2780")).toBe("https://wa.me/5493517592780");
    expect(whatsappHref("+54 9 351 759 2780")).toBe("https://wa.me/5493517592780");
    expect(whatsappHref("+5493517592780")).toBe("https://wa.me/5493517592780");
  });
  it("leaves other countries alone", () => {
    expect(whatsappHref("+56 9 1234 5678")).toBe("https://wa.me/56912345678");
    expect(whatsappHref("+34 612 345 678")).toBe("https://wa.me/34612345678");
  });
  it("fixes the text to save, keeping what the person typed", () => {
    expect(withArgentinaMobileNine("+54 298 400 0000")).toBe("+54 9 298 400 0000");
    expect(withArgentinaMobileNine("+542984000000")).toBe("+54 9 2984000000");
    expect(withArgentinaMobileNine("+54 9 298 400 0000")).toBe("+54 9 298 400 0000");
    expect(withArgentinaMobileNine("+34 612 345 678")).toBe("+34 612 345 678");
    expect(withArgentinaMobileNine("298 400 0000")).toBe("298 400 0000");
  });
});

describe("Argentine national format / formato nacional de Argentina", () => {
  it("completes a 10-digit national number, with or without the leading 0", () => {
    expect(argentinaNationalToInternational("3517592780")).toBe("+54 9 3517592780");
    expect(argentinaNationalToInternational("0351 759 2780")).toBe("+54 9 3517592780");
    expect(argentinaNationalToInternational("(351) 759-2780")).toBe("+54 9 3517592780");
  });
  it("leaves everything else untouched, including numbers with the 15 prefix / deja todo lo demás, incluso el prefijo 15", () => {
    expect(argentinaNationalToInternational("+54 9 351 759 2780")).toBe("+54 9 351 759 2780");
    expect(argentinaNationalToInternational("+34 612 345 678")).toBe("+34 612 345 678");
    expect(argentinaNationalToInternational("351 15 759 2780")).toBe("351 15 759 2780");
    expect(argentinaNationalToInternational("12345")).toBe("12345");
  });
});
