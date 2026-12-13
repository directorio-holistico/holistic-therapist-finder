"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button-styles";

// "Copiar enlace": copies the public address of the profile. If the browser refuses (old browser, no permission), it says so in
// words and the address stays visible as text, so it can be selected by hand. The result is announced to screen readers.
// "Copiar enlace": copia la dirección pública del perfil. Si el navegador no lo permite (navegador viejo, sin permiso), lo dice con
// palabras y la dirección queda a la vista como texto, para seleccionarla a mano. El resultado se anuncia a lectores de pantalla.

type CopyState = "idle" | "copied" | "failed";

const ICON = { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", width: 18, height: 18, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, focusable: false };

export function CopyLinkButton({ url }: { url: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copy() {
    let next: CopyState = "copied";
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      next = "failed";
    }
    setState(next);
    if (timer.current) clearTimeout(timer.current);
    if (next === "copied") timer.current = setTimeout(() => setState("idle"), 3000);
  }

  return (
    <div>
      <button type="button" onClick={copy} className={`${buttonClass("secondary", { compact: true })} w-full gap-2`}>
        <svg {...ICON}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V6a2 2 0 0 1 2-2h9" />
        </svg>
        {state === "copied" ? "¡Enlace copiado!" : "Copiar enlace"}
      </button>
      <p role="status" className={`mt-2 text-sm ${state === "failed" ? "font-medium text-peligro-texto" : "sr-only"}`}>
        {state === "copied" && "Enlace copiado."}
        {state === "failed" && "No pudimos copiarlo automáticamente. Seleccioná la dirección de arriba y copiala."}
      </p>
    </div>
  );
}
