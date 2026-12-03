// One place for how a button looks. It returns the class text, so it works the same on a <button>, a Next.js <Link> and an <a>, in server and client components.
// Un solo lugar para el aspecto de un botón. Devuelve el texto de clases, así sirve igual en un <button>, un <Link> de Next.js y un <a>, en componentes de servidor y de cliente.

export type ButtonVariant = "primary" | "secondary";

// Every button is at least 44 px tall (comfortable to tap on a phone) and shows a visible focus ring for the keyboard.
// Todo botón mide al menos 44 px de alto (cómodo de tocar en el celular) y muestra un anillo de foco visible para el teclado.
const BASE = "inline-flex min-h-11 items-center justify-center rounded-full font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento disabled:opacity-60";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-boton text-boton-texto",
  secondary: "border border-tinta text-tinta hover:bg-superficie",
};

/** Class text of a button. `compact` makes the sides narrower (px-4 instead of px-5); `extra` adds classes that are specific to one place. / Texto de clases de un botón. `compact` angosta los costados (px-4 en vez de px-5); `extra` suma clases propias de un lugar. */
export function buttonClass(variant: ButtonVariant, options: { compact?: boolean; extra?: string } = {}): string {
  const sides = options.compact === true ? "px-4" : "px-5";
  return [BASE, VARIANTS[variant], sides, options.extra].filter((part): part is string => part !== undefined && part !== "").join(" ");
}
