"use client";

// Therapies of a list row as one block of text, two lines at most. Whole names only: a name is never cut in half. What does not fit is replaced by "+N".
// Terapias de una fila de la lista como un bloque de texto, dos renglones como máximo. Solo nombres completos: ningún nombre se corta a la mitad. Lo que no entra se reemplaza por "+N".

import { useLayoutEffect, useRef, useState } from "react";

export function TherapyLine({ names }: { names: readonly string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  // How many names are shown. It starts with all of them and goes down one by one until the text fits in two lines.
  // Cuántos nombres se muestran. Empieza con todos y baja de a uno hasta que el texto entra en dos renglones.
  const [fit, setFit] = useState(names.length);
  // Width the current `fit` was measured for: when the box changes size (rotating the phone, resizing), it is measured again from all the names.
  // Ancho para el que se midió `fit`: si la caja cambia de tamaño (girar el celular, redimensionar), se mide de nuevo desde todos los nombres.
  const [measuredFor, setMeasuredFor] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const width = Math.round(el.clientWidth);
    if (measuredFor !== width) {
      setMeasuredFor(width);
      setFit(names.length);
      return;
    }
    if (el.scrollHeight > el.clientHeight + 1 && fit > 1) setFit(fit - 1);
  }, [fit, measuredFor, names]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    let lastWidth = Math.round(el.clientWidth);
    const observer = new ResizeObserver(() => {
      // Only a change of width matters: showing fewer names changes the height, and that must not start a new measurement.
      // Solo importa un cambio de ancho: mostrar menos nombres cambia el alto, y eso no debe iniciar otra medición.
      const width = Math.round(el.clientWidth);
      if (width === lastWidth) return;
      lastWidth = width;
      setMeasuredFor(null);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shown = names.slice(0, fit);
  const hidden = names.length - shown.length;

  return (
    <p ref={ref} className="mt-1 max-h-10 overflow-hidden text-sm leading-5 text-tinta">
      <span className="sr-only">Terapias: </span>
      {shown.map((name, index) => (
        <span key={`${index}-${name}`}>
          <span className="inline-block max-w-full truncate align-top">
            {name}
            {index < shown.length - 1 || hidden > 0 ? " ·" : ""}
          </span>{" "}
        </span>
      ))}
      {hidden > 0 && (
        <span className="inline-block align-top text-apagado">
          <span aria-hidden="true">+{hidden}</span>
          <span className="sr-only">y {hidden} más</span>
        </span>
      )}
    </p>
  );
}
