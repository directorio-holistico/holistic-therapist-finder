"use client";

// "Assign city": the administrator picks the catalog city for a therapist who asked for one that was not in the list.
// "Asignar ciudad": el administrador elige la ciudad del catálogo para quien pidió una que no estaba en la lista.

import { useActionState } from "react";
import { assignCity, type DecisionState } from "./actions";

const INITIAL: DecisionState = { status: "idle", message: "" };
const FIELD = "min-h-11 w-full rounded-xl border border-campo bg-superficie p-3 text-base text-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-acento";

export function AssignCityForm({ revisionId, requestId, options, suggestedId }: {
  revisionId: string; requestId: number; options: { id: number; name: string }[]; suggestedId: number | null;
}) {
  const [state, assign, assigning] = useActionState(assignCity, INITIAL);
  return (
    <form action={assign} className="mt-3 grid gap-2">
      <input type="hidden" name="revisionId" value={revisionId} />
      <input type="hidden" name="requestId" value={requestId} />
      <label htmlFor="locationId" className="font-medium">Ciudad del catálogo</label>
      <p id="locationId-help" className="text-sm">
        {suggestedId !== null ? "Ya está en el catálogo con ese nombre: viene elegida." : "Si no figura en la lista, cargala primero en la base (con su migración) y recargá esta página."}
      </p>
      <select id="locationId" name="locationId" required defaultValue={suggestedId ?? ""} aria-describedby="locationId-help" className={FIELD}>
        <option value="" disabled>Elegí una ciudad…</option>
        {options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>
      {state.status === "error" && <p role="alert" className="text-peligro-texto">{state.message}</p>}
      <button type="submit" disabled={assigning || options.length === 0}
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-boton px-5 font-medium text-boton-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento disabled:opacity-50">
        {assigning ? "Asignando…" : "Asignar ciudad"}
      </button>
    </form>
  );
}
