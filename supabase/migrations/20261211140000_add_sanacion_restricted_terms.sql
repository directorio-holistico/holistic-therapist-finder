-- Restricted terms, decision of the site owner of 11/12/2026: add the "sanación" family (sanacion, sanaciones, sanar, sanamos,
-- sanador, sanadora). Reference data only: NOT a security change (no new table, grant, policy or function).
-- Términos restringidos, decisión del dueño del sitio del 11/12/2026: sumar la familia "sanación" (sanacion, sanaciones, sanar,
-- sanamos, sanador, sanadora). Solo datos de referencia: NO es un cambio de seguridad (sin tablas, permisos, políticas ni funciones).
--
--  * Same rule as the rest of the list: a restricted term FLAGS a revision, it never blocks it (the admin sees it in the queue and the
--    therapist can check a text in advance). Matching is by whole word, lower case, no accents: "sanar" does not match "sanarte".
--    Misma regla que el resto de la lista: un término restringido MARCA la revisión, nunca la bloquea (el admin lo ve en la cola y el
--    terapeuta puede revisar un texto antes). Coincidencia por palabra completa, sin mayúsculas ni tildes: "sanar" no marca "sanarte".
--  * Idempotent: a term that already exists is NOT inserted again and NOT modified (if the admin deactivated it, it stays inactive).
--    Idempotente: un término que ya existe NO se vuelve a insertar y NO se modifica (si el admin lo desactivó, sigue inactivo).
--  * Terms are written already normalized (the table has a trigger and a check for that). Already published profiles are NOT
--    re-flagged: flags are computed when a revision is sent.
--    Los términos van ya normalizados (la tabla tiene un trigger y un check para eso). Los perfiles ya publicados NO se vuelven a
--    marcar: las marcas se calculan cuando se envía una revisión.

insert into public.restricted_terms (term, note) values
  ('sanacion',   'healing claim'),
  ('sanaciones', 'healing claim'),
  ('sanar',      'healing claim'),
  ('sanamos',    'healing claim'),
  ('sanador',    'healing claim'),
  ('sanadora',   'healing claim')
on conflict (term) do nothing;
