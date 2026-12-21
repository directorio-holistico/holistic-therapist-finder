// One read of the published profiles per request, shared by the page head (metadata) and the page itself.
// Una sola lectura de los perfiles publicados por pedido, compartida entre el encabezado (metadata) y la página.

import { cache } from "react";
import { getSeoRows } from "@/lib/catalog-cache";
import { buildSeoIndex } from "@/lib/seo-places";

export const loadSeoIndex = cache(async () => buildSeoIndex(await getSeoRows()));
