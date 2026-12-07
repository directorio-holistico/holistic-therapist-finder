// Links built from a revealed contact. The value comes from the database and was written by the therapist, so it is checked
// again before it becomes a link: anything odd is shown as plain text, never as a link.
// Enlaces armados con un contacto revelado. El valor viene de la base y lo escribió el terapeuta, así que se revisa de nuevo
// antes de volverse enlace: lo raro se muestra como texto plano, nunca como enlace.

const CONTACT_TYPE_LABELS: Record<string, string> = { phone: "Teléfono", email: "Mail" };
export const labelContactType = (code: string): string => CONTACT_TYPE_LABELS[code] ?? code;

const digitsOf = (value: string) => value.replace(/[^0-9]/g, "");

export function phoneHref(value: string): string | null {
  if (!/^\+?[0-9 ()-]+$/.test(value)) return null;
  const digits = digitsOf(value);
  if (digits.length < 6 || digits.length > 15) return null;
  return `tel:${value.trim().startsWith("+") ? "+" : ""}${digits}`;
}

// Fixed first message of the WhatsApp chat: no personal data of the visitor, no health data, no promise. It only tells the therapist where the visitor came from.
// Primer mensaje fijo del chat de WhatsApp: sin datos personales del visitante, sin datos de salud, sin promesas. Solo le dice al terapeuta de dónde viene.
export const WHATSAPP_GREETING = "Hola, te encontré en Faro Holístico.";

// WhatsApp needs the country code: only a number written with "+" gets a link. The optional text is URL-encoded.
// WhatsApp necesita el código de país: solo un número escrito con "+" recibe enlace. El texto opcional va codificado para URL.
// Argentine mobiles need a 9 after the country code to open a WhatsApp chat (+54 9 area number). A "+54" number of 12 digits
// (54 + 10) without that 9 gets it; any other number is left alone. The text typed by the person is not rewritten here.
// Los celulares de Argentina necesitan un 9 después del código de país para abrir el chat de WhatsApp (+54 9 característica número).
// Un número "+54" de 12 dígitos (54 + 10) sin ese 9 lo recibe; cualquier otro queda igual. Acá no se reescribe lo que escribió la persona.
const needsArgentinaNine = (digits: string) => digits.length === 12 && digits.startsWith("54") && digits[2] !== "9";

// Same rule applied to the text that is saved when "Atiendo WhatsApp" is ticked: "+54 298 400 0000" becomes "+54 9 298 400 0000".
// La misma regla aplicada al texto que se guarda cuando está tildado "Atiendo WhatsApp": "+54 298 400 0000" pasa a "+54 9 298 400 0000".
export function withArgentinaMobileNine(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.startsWith("+") || !/^\+[0-9 ()-]+$/.test(trimmed) || !needsArgentinaNine(digitsOf(trimmed))) return value;
  return trimmed.replace(/^\+\s*54[\s()-]*/, "+54 9 ");
}

// A number typed the way people dial it inside Argentina ("351 759 2780", "0351 759 2780"; 10 digits once the 0 is dropped) becomes
// "+54 9 ..." when the therapist works in Argentina. Anything else is returned untouched (the "15" prefix is not guessed).
// Un número escrito como se marca dentro de Argentina ("351 759 2780", "0351 759 2780"; 10 dígitos sin el 0) pasa a "+54 9 ..."
// cuando la persona atiende en Argentina. Todo lo demás vuelve igual (el prefijo "15" no se adivina).
export function argentinaNationalToInternational(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith("+") || !/^[0-9 ()-]+$/.test(trimmed)) return value;
  const digits = digitsOf(trimmed).replace(/^0/, "");
  return digits.length === 10 ? `+54 9 ${digits}` : value;
}

export function whatsappHref(value: string, text?: string): string | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith("+") || !/^\+[0-9 ()-]+$/.test(trimmed)) return null;
  let digits = digitsOf(trimmed);
  if (digits.length < 8 || digits.length > 15) return null;
  if (needsArgentinaNine(digits)) digits = `549${digits.slice(2)}`;
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
}

export function emailHref(value: string): string | null {
  return /^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(value) ? `mailto:${value}` : null;
}
