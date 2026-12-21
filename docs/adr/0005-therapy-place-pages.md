# ADR-0005: Therapy and place pages (SEO)
# ADR-0005: Páginas por terapia y lugar (SEO)

**Status / Estado:** Accepted / Aceptada. Replaces / Reemplaza ADR-0004 (URL structure part).
**Date / Fecha:** 2026-12-21. **Decided by / Decidió:** the project owner / el dueño del proyecto.

---

## English

### Context
- People search the web for "reiki in Córdoba", not for a therapist's name. Today only the home, the profiles and the legal pages can be found by search engines; `/buscar` is `noindex` on purpose (filter page).
- The site has few therapists per place, so pages with one therapist in a city would be thin and low quality.
- One developer, no extra cost, no database change wanted.

### Decision
Three public levels, with the therapy first: `/terapias/reiki`, `/terapias/reiki/argentina`, `/terapias/reiki/argentina/cordoba`, plus the list `/terapias`.
A page exists only with enough published therapists: therapy ≥ 1, therapy + country ≥ 2, therapy + city ≥ 2. Below the minimum the page answers 404 (not found), has `noindex` and is not in the sitemap.
Slugs are computed in code from the short name of the therapy and the names of the country and city (no accents, lowercase). If two different items give the same slug, both get `-id`.
The country prefix of ADR-0004 (`/ar`, `/mx`, `/es`) is dropped.

### Why
1. The therapy is what people search for; the place narrows it.
2. Minimums avoid thin pages that search engines treat as low quality.
3. No database change: pages are built from the public view `public_profile_cards` (published profiles, no phone or mail).
4. The introductory text of each therapy is informative, written by the site and approved by the owner; it never promises cures or treatment (moderation criteria).

### Alternatives considered
- Country prefix (`/ar/reiki`): rejected, it repeats the country in every address and splits the therapy page.
- Slug column in the database: rejected for now (migration with no benefit while names do not change).
- A page for every combination: rejected (thin pages).

### Consequences
- A slug changes if the name changes or if a second item with the same slug appears (the old address would give 404). Revisit with a stored slug if it happens.
- The data is cached a few minutes: a new therapist shows up in the pages shortly after approval.
- With streaming, a missing page may answer status 200 with `noindex` instead of a true 404 [INFERRED: same pattern as the profile page]. The sitemap never lists it. Verify with Search Console.
- Revisit when there are more than ~1,000 published profiles (the pages read all rows).

---

## Español

### Contexto
- La gente busca en la web "reiki en Córdoba", no el nombre de un terapeuta. Hoy los buscadores solo pueden encontrar la home, los perfiles y las páginas legales; `/buscar` es `noindex` a propósito (es una página de filtros).
- El sitio tiene pocos terapeutas por lugar: una página con un solo terapeuta en una ciudad sería flaca y de baja calidad.
- Una sola persona desarrollando, sin costo extra y sin cambios en la base.

### Decisión
Tres niveles públicos, con la terapia primero: `/terapias/reiki`, `/terapias/reiki/argentina`, `/terapias/reiki/argentina/cordoba`, más la lista `/terapias`.
Una página existe solo con suficientes terapeutas publicados: terapia ≥ 1, terapia + país ≥ 2, terapia + ciudad ≥ 2. Debajo del mínimo la página responde 404 (no encontrada), lleva `noindex` y no está en el sitemap.
Los slugs se calculan en el código con el nombre corto de la terapia y los nombres de país y ciudad (sin tildes, en minúsculas). Si dos ítems distintos dan el mismo slug, ambos reciben `-id`.
Se descarta el prefijo de país de ADR-0004 (`/ar`, `/mx`, `/es`).

### Por qué
1. La terapia es lo que la gente busca; el lugar la acota.
2. Los mínimos evitan páginas flacas que los buscadores consideran de baja calidad.
3. Sin cambios en la base: las páginas salen de la vista pública `public_profile_cards` (perfiles publicados, sin teléfono ni mail).
4. El texto de introducción de cada terapia es informativo, lo escribe el sitio y lo aprueba el titular; nunca promete curas ni tratamientos (criterios de moderación).

### Alternativas consideradas
- Prefijo de país (`/ar/reiki`): descartada, repite el país en cada dirección y parte la página de la terapia.
- Columna de slug en la base: descartada por ahora (una migración sin beneficio mientras los nombres no cambien).
- Una página por cada combinación: descartada (páginas flacas).

### Consecuencias
- Un slug cambia si cambia el nombre o si aparece un segundo ítem con el mismo slug (la dirección vieja daría 404). Revisar con un slug guardado si pasa.
- Los datos se guardan en caché unos minutos: un terapeuta nuevo aparece en las páginas poco después de aprobarse.
- Con streaming, una página inexistente puede responder 200 con `noindex` en vez de un 404 verdadero [INFERIDO: mismo patrón que la página de perfil]. El sitemap nunca la lista. Verificar con Search Console.
- Revisar cuando haya más de ~1.000 perfiles publicados (las páginas leen todas las filas).
