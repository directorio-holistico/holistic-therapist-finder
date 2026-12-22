// One read of the published profiles per request, shared by the page head (metadata) and the page itself.
// connection() makes the read happen when a visitor asks, never during the build (the build has no database keys).
// Una sola lectura de los perfiles publicados por pedido, compartida entre el encabezado (metadata) y la página.
// connection() hace que la lectura ocurra cuando llega un visitante, nunca durante el build (el build no tiene claves de la base).

import { connection } from "next/server";
import { cache } from "react";
import { getSeoRows } from "@/lib/catalog-cache";
import { buildSeoIndex } from "@/lib/seo-places";

export const loadSeoIndex = cache(async () => {
  await connection();
  return buildSeoIndex(await getSeoRows());
});
