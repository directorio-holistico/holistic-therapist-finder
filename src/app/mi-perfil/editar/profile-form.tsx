"use client";

import Link from "next/link";
import { unstable_isUnrecognizedActionError } from "next/navigation";
import { useActionState, useCallback, useRef, useState, useTransition } from "react";
import { SearchableSelect } from "@/components/searchable-select";
import type { ChildOption, CountryOption, FormCatalogs } from "@/lib/catalogs";
import { labelLanguage, labelRateAudience, labelServiceMode, labelSessionFormat } from "@/lib/labels";
import { PHOTO_UNCONFIRMED_MESSAGE } from "@/lib/photo-rules";
import { countText, LIMITS, type FormDefaults } from "@/lib/profile-form";
import { missingBySection, REQUIRED_SECTIONS, sectionOfField, type MissingBySection, type SectionId } from "@/lib/profile-missing";
import { runGuarded, STALE_MESSAGE } from "@/lib/stale-action";
import { discardDraft } from "../discard-draft-action";
import { saveProfile, type EditState } from "./actions";
import { checkRestrictedTerms, type CheckTermsResult } from "./check-terms-action";
import { collectCheckedTexts, fieldLabel, withIntent, type FlaggedField } from "@/lib/restricted-check";
import { PhotoField } from "./photo-field";
import { buttonClass } from "@/components/button-styles";

const INITIAL: EditState = { status: "idle", message: "", fields: [], flagged: [] };
// Shown when this page was opened before a deploy and the server no longer knows its action (the form stays as the person left it).
// Se muestra cuando esta página se abrió antes de un deploy y el servidor ya no conoce su acción (el formulario queda como lo dejó la persona).
const STALE: EditState = { status: "error", message: STALE_MESSAGE, fields: [], flagged: [] };
function saveGuarded(previous: EditState, data: FormData): Promise<EditState> {
  return runGuarded(() => saveProfile(previous, data), unstable_isUnrecognizedActionError, STALE);
}
// If the pre-send check cannot run (offline, old page, error) the profile is sent as always: the check only advises, it never blocks.
// Si el chequeo previo al envío no puede correr (sin conexión, página vieja, error) el perfil se envía como siempre: solo avisa, nunca bloquea.
const CHECK_FAILED: CheckTermsResult = { status: "error" };
function checkGuarded(texts: Parameters<typeof checkRestrictedTerms>[0]): Promise<CheckTermsResult> {
  return runGuarded(() => checkRestrictedTerms(texts), unstable_isUnrecognizedActionError, CHECK_FAILED);
}
// Resolves after the browser has painted two frames (React has committed by then), or after 150 ms if frames do not run (background tab).
// Se resuelve cuando el navegador pintó dos cuadros (React ya confirmó el cambio), o a los 150 ms si los cuadros no corren (pestaña en segundo plano).
function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, 150);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => { window.clearTimeout(timer); resolve(); }));
  });
}
const FIELD = "min-h-11 w-full rounded-xl border border-campo bg-superficie p-3 text-base text-tinta focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-acento";
const LABEL = "font-medium text-tinta";
// Chrome ignores autocomplete="off" on fields it takes for address fields; a value it does not recognize is never filled.
// Chrome ignora autocomplete="off" en campos que cree de dirección; un valor que no reconoce nunca se rellena.
const NO_AUTOFILL = "nope";
const HELP = "text-sm text-apagado";
// Looks shared by the sections and buttons of this form (same shapes as the site header and the search). / Looks compartidos por las secciones y botones de este formulario (mismas formas que el encabezado y el buscador).
const SECTION_TITLE = "font-display text-xl font-semibold text-tinta";
const PRIMARY = buttonClass("primary");
const SECONDARY = buttonClass("secondary");

type Props = {
  defaults: FormDefaults;
  catalogs: FormCatalogs;
  countries: CountryOption[];
  regions: ChildOption[];
  cities: ChildOption[];
  initialCountryId: number | null;
  initialRegionId: number | null;
  missingCity: { regionId: number; cityName: string } | null;
  lastRejection: string | null;
  livePhotoUrl: string | null;
  pendingPhotoUrl: string | null;
  photoLost: boolean;
  // a draft is saved in the database (so "Descartar cambios" has something to throw away besides what is on screen) / hay un borrador guardado en la base
  hasDraft: boolean;
};

// A text box with a live character counter. It NEVER cuts what the person types or pastes (no maxLength): if the text is too long
// the counter turns red and says by how much. The box grows with the text, so there is no small inner scroll area to get stuck in.
// Caja de texto con contador. NUNCA corta lo que la persona escribe o pega (sin maxLength): si el texto es largo, el contador se
// pone rojo y dice por cuánto. La caja crece con el texto, así no hay una zona de scroll chica donde trabarse.
function CountedText({ id, name, label, rows, max, multiline, defaultValue, help, invalid }: {
  id: string; name: string; label: string; rows: number; max: number; multiline: boolean; defaultValue: string; help: string; invalid: boolean;
}) {
  const [length, setLength] = useState(countText(defaultValue, multiline));
  const over = length - max;
  const fit = (element: HTMLTextAreaElement | null) => {
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight + (element.offsetHeight - element.clientHeight)}px`;
  };
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className={LABEL}>{label}</label>
      <textarea id={id} name={name} rows={rows} defaultValue={defaultValue} ref={fit} aria-describedby={`${id}-help`} aria-invalid={invalid || over > 0}
        onChange={(event) => { setLength(countText(event.target.value, multiline)); fit(event.target); }} className={`${FIELD} resize-y`} />
      <p id={`${id}-help`} className={HELP}>{help} <span aria-live="off">({length}/{max})</span></p>
      {over > 0 && (
        <p role="status" className="text-sm font-medium text-peligro-texto">
          Te pasaste por {over} {over === 1 ? "carácter" : "caracteres"}. Acortá el texto para poder enviarlo: no se corta solo.
        </p>
      )}
    </div>
  );
}

function CheckGroup({ legend, name, options, selected, label }: {
  legend: string; name: string; options: { id: number; code: string }[]; selected: number[]; label: (code: string) => string;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className={LABEL}>{legend}</legend>
      {options.map((option) => (
        <label key={option.id} className="flex items-center gap-3 text-tinta">
          <input type="checkbox" name={name} value={option.id} defaultChecked={selected.includes(option.id)} className="h-5 w-5 accent-acento" />
          {label(option.code)}
        </label>
      ))}
    </fieldset>
  );
}

// The currency code drawn inside the rate box, so it is clear which currency the number is in. Decorative: the label already says it.
// El código de la moneda dibujado dentro de la caja de la tarifa, para que quede claro en qué moneda está el número. Decorativo: la etiqueta ya lo dice.
function CurrencyBadge({ code }: { code: string | null }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-apagado">
      {code ?? "—"}
    </span>
  );
}

// One block of the form: a closed-by-default <details> whose header says if it is required and whether it is complete. The inputs stay in the
// page when it is closed, so everything is still sent. / Un bloque del formulario: un <details> cerrado por defecto cuyo encabezado dice si es
// obligatorio y si está completo. Los campos siguen en la página aunque esté cerrado, así que todo se sigue enviando.
type SectionStatus = "complete" | "missing" | "review" | null;
// Colors of the state mark (green = complete, amber = missing, red = filled in wrongly). The word is always written too, so color is never the only signal.
// Colores de la marca de estado (verde = completo, ámbar = falta, rojo = mal completado). La palabra siempre está escrita, así que el color nunca es la única señal.
const PILL = "rounded-full border px-2 py-0.5 text-sm font-medium";
const PILL_OK = `${PILL} border-ok-borde bg-ok-fondo text-ok-texto`;
const PILL_MISSING = `${PILL} border-aviso-borde bg-aviso-fondo text-aviso-texto`;
const PILL_REVIEW = `${PILL} border-peligro-borde bg-peligro-fondo text-peligro-texto`;
function Accordion({ id, title, required, status, issues, open, onToggle, children }: {
  id: SectionId; title: string; required: boolean; status: SectionStatus; issues: string[]; open: boolean; onToggle: (open: boolean) => void; children: React.ReactNode;
}) {
  return (
    <details id={`acc-${id}`} open={open} onToggle={(event) => onToggle(event.currentTarget.open)} className="group rounded-xl border border-linea bg-superficie">
      <summary className="flex min-h-14 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento">
        <span className="font-display text-xl font-semibold text-tinta">{title}</span>
        <span className="text-sm text-apagado">{required ? "Obligatorio" : "Opcional"}</span>
        <span className="ml-auto flex items-center gap-2">
          {status === "complete" && <span className={PILL_OK}><span aria-hidden="true">✓ </span>Completo</span>}
          {status === "missing" && <span className={PILL_MISSING}>Falta completar</span>}
          {status === "review" && <span className={PILL_REVIEW}>Revisalo</span>}
          <span aria-hidden="true" className="text-apagado transition-transform motion-reduce:transition-none group-open:rotate-180">▾</span>
        </span>
      </summary>
      <div className="grid gap-4 border-t border-linea p-4">
        {issues.length > 0 && (
          <ul className="list-disc pl-5 text-sm font-medium text-aviso-texto">
            {issues.map((message) => <li key={message}>{message}</li>)}
          </ul>
        )}
        {children}
      </div>
    </details>
  );
}

// One therapy box inside the therapies block: closed by default, with the therapy chosen and its state in the header.
// Una caja de terapia dentro del bloque de terapias: cerrada por defecto, con la terapia elegida y su estado en el encabezado.
function SlotBox({ title, tag, name, status, issues, open, onToggle, children }: {
  title: string; tag: string; name: string | null; status: SectionStatus; issues: string[]; open: boolean; onToggle: (open: boolean) => void; children: React.ReactNode;
}) {
  return (
    <details open={open} onToggle={(event) => onToggle(event.currentTarget.open)} className="group rounded-xl border border-linea bg-fondo">
      <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento">
        <span className="font-medium text-tinta">{title}</span>
        <span className="text-sm text-apagado">{tag}</span>
        <span className="text-sm text-tinta">{name ?? "Sin elegir"}</span>
        <span className="ml-auto flex items-center gap-2">
          {status === "complete" && <span className={PILL_OK}><span aria-hidden="true">✓ </span>Completa</span>}
          {status === "missing" && <span className={PILL_MISSING}>Falta completar</span>}
          <span aria-hidden="true" className="text-apagado transition-transform motion-reduce:transition-none group-open:rotate-180">▾</span>
        </span>
      </summary>
      <div className="grid gap-3 border-t border-linea p-4">
        {issues.length > 0 && (
          <ul className="list-disc pl-5 text-sm font-medium text-aviso-texto">
            {issues.map((message) => <li key={message}>{message}</li>)}
          </ul>
        )}
        {children}
      </div>
    </details>
  );
}

export function ProfileForm({ defaults, catalogs, countries, regions, cities, initialCountryId, initialRegionId, missingCity, lastRejection, livePhotoUrl, pendingPhotoUrl, photoLost, hasDraft }: Props) {
  const [state, action, pending] = useActionState(saveGuarded, INITIAL);
  const [, startTransition] = useTransition();
  const [countryId, setCountryId] = useState<number | null>(initialCountryId);
  const [regionId, setRegionId] = useState<number | null>(initialRegionId);
  // true from the first edit until the person saves or sends / true desde la primera edición hasta que guarda o envía
  const [dirty, setDirty] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  // a picture is chosen but not uploaded: saving or sending is blocked until the person uploads or cancels it / hay una imagen elegida sin subir: se bloquea guardar o enviar hasta que la suba o la cancele
  const [photoChoosing, setPhotoChoosing] = useState(false);
  const [photoWarn, setPhotoWarn] = useState(false);
  const handlePhotoChoosing = useCallback((open: boolean) => {
    setPhotoChoosing(open);
    if (!open) setPhotoWarn(false);
  }, []);
  // the "my therapy is not in the list" box starts open when a request is already written / la caja "mi terapia no está" arranca abierta si ya hay un pedido escrito
  const [suggestOpen, setSuggestOpen] = useState(defaults.suggestedTherapy !== "");
  const [discardError, setDiscardError] = useState("");
  // Pre-send check of restricted words: the fields where some were found (null = nothing to show) and "the check is running".
  // Chequeo previo de palabras restringidas: los campos donde se encontraron (null = nada para mostrar) y "el chequeo está corriendo".
  const [termsWarning, setTermsWarning] = useState<FlaggedField[] | null>(null);
  const [termsChecking, setTermsChecking] = useState(false);
  const formEl = useRef<HTMLFormElement | null>(null);
  // What still blocks sending, recomputed from the real form on every change (null until the first reading in the browser).
  // Qué falta para poder enviar, recalculado desde el formulario real en cada cambio (null hasta la primera lectura en el navegador).
  const [missing, setMissing] = useState<MissingBySection | null>(null);
  const checkMissing = useCallback((form: HTMLFormElement) => {
    const minorUnits = new Map(catalogs.currencies.map((currency) => [currency.id, currency.minorUnits]));
    setMissing(missingBySection(new FormData(form), new Date().getFullYear(), minorUnits));
  }, [catalogs.currencies]);
  const formRef = useCallback((form: HTMLFormElement | null) => { formEl.current = form; if (form) checkMissing(form); }, [checkMissing]);
  // Every block starts closed; one opens by itself when the server reports an error inside it.
  // Todos los bloques arrancan cerrados; uno se abre solo cuando el servidor informa un error adentro.
  const [openSections, setOpenSections] = useState<Record<SectionId, boolean>>({ datos: false, lugar: false, terapias: false, idiomas: false, contacto: false, foto: false, destacar: false });
  const setSectionOpen = (id: SectionId, open: boolean) => setOpenSections((previous) => ({ ...previous, [id]: open }));
  // The therapy boxes also start closed. / Las cajas de terapia también arrancan cerradas.
  const [openSlots, setOpenSlots] = useState<boolean[]>(() => defaults.therapies.map(() => false));
  const setSlotOpen = (index: number, open: boolean) => setOpenSlots((previous) => previous.map((value, position) => (position === index ? open : value)));
  const [cityMissing, setCityMissing] = useState<boolean>(missingCity !== null);
  // The chosen currencies are kept here so each therapy box can show them next to its rate (people mixed them up).
  // Las monedas elegidas se guardan acá para que cada caja de terapia las muestre junto a su tarifa (se confundían).
  const [currencyIds, setCurrencyIds] = useState<{ own: string; other: string }>({ own: String(defaults.currencyOwn ?? ""), other: String(defaults.currencyOther ?? "") });
  const currencyCode = (id: string) => catalogs.currencies.find((currency) => String(currency.id) === id)?.code ?? null;
  const regionOptions = regions.filter((region) => region.parentId === countryId);
  const cityOptions = cities.filter((city) => city.parentId === regionId);
  // A region with no cities loaded: there is nothing to pick, so the person writes hers (no empty list, no error, no checkbox).
  // Una región sin ciudades cargadas: no hay nada para elegir, así que la persona escribe la suya (sin lista vacía, sin error, sin tilde).
  const noCities = regionId !== null && cityOptions.length === 0;
  const typedCity = cityMissing || noCities;
  const invalid = (field: string) => state.status === "error" && state.fields.includes(field);
  const sectionsWithIssue = new Set(state.status === "error" ? state.fields.map(sectionOfField) : []);
  const isOpen = (id: SectionId) => openSections[id] || sectionsWithIssue.has(id);
  const slotStatus = (index: number): SectionStatus => {
    const slot = missing?.slots[index];
    if (!slot) return null;
    if (slot.issues.length > 0) return "missing";
    return slot.therapyId !== null ? "complete" : null;
  };
  const slotsWithIssue = new Set(state.status === "error" ? state.fields.filter((field) => sectionOfField(field) === "terapias").map((field) => Number(/_(\d+)$/.exec(field)?.[1] ?? -1)) : []);
  const statusOf = (id: SectionId): SectionStatus => {
    if (missing === null) return null;
    const hasIssues = missing.sections[id].length > 0;
    if (id === "destacar" || id === "foto") return hasIssues ? "review" : null;
    return hasIssues ? "missing" : "complete";
  };
  const doneCount = missing === null ? 0 : REQUIRED_SECTIONS.filter((id) => missing.sections[id].length === 0).length;
  const sectionProps = (id: SectionId) => ({ id, status: statusOf(id), issues: missing?.sections[id] ?? [], open: isOpen(id), onToggle: (open: boolean) => setSectionOpen(id, open) });
  // The reason why nothing moved forward, shown right above the buttons (always on screen) and not only far away in its own section.
  // El motivo por el que no se avanzó, justo arriba de los botones (siempre a la vista) y no solo lejos, en su propia sección.
  const blockMessage = photoWarn && photoChoosing ? PHOTO_UNCONFIRMED_MESSAGE : state.status === "error" ? state.message : "";

  if (state.status === "submitted") {
    return (
      <section className="mt-6 rounded-xl border border-linea bg-superficie p-5" role="status">
        <h2 className={SECTION_TITLE}>{state.message}</h2>
        <p className="mt-1 text-apagado">Te avisamos cuando esté revisado. Mientras tanto no podés cambiarlo.</p>
        {state.flagged.length > 0 && (
          <p className="mt-2 text-apagado">
            Ojo: encontramos palabras que suelen rechazarse ({state.flagged.join(", ")}). No promete cura ni trata enfermedades: si querés, corregilas y volvé a enviar cuando te respondamos.
          </p>
        )}
        <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/mi-perfil" className="text-acento underline underline-offset-4">Volver a mi perfil</Link>
          <Link href="/" className="text-acento underline underline-offset-4">Ir al inicio</Link>
        </p>
      </section>
    );
  }

  // "Descartar cambios": throws away the saved draft AND what is on screen, then goes back to "My profile". The published profile and
  // every photo stay as they are. It asks first, because it cannot be undone. Without a saved draft the server just sends the person back.
  // "Descartar cambios": tira el borrador guardado Y lo que hay en pantalla, y vuelve a "Mi perfil". El perfil publicado y las fotos
  // quedan como están. Pregunta antes, porque no se puede deshacer. Sin borrador guardado, el servidor solo la devuelve a "Mi perfil".
  function handleDiscard() {
    const question = hasDraft
      ? "¿Descartar los cambios guardados como borrador y lo que cambiaste en esta pantalla? No se puede deshacer. Tu perfil publicado no se modifica."
      : "¿Descartar lo que cambiaste en esta pantalla? Se pierde y no se puede deshacer. Tu perfil publicado no se modifica.";
    if (!window.confirm(question)) return;
    setDiscardError("");
    setDiscarding(true);
    setDirty(false);
    startTransition(async () => {
      const result = await runGuarded(
        () => discardDraft({ status: "idle", message: "" }),
        unstable_isUnrecognizedActionError,
        { status: "error" as const, message: "El sitio se actualizó y esta pantalla quedó vieja. Tocá «Recargar la página» y probá de nuevo." },
      );
      // on success the server redirects and this line is never reached / si salió bien el servidor redirige y esta línea no se alcanza
      setDiscarding(false);
      if (result.status === "error") setDiscardError(result.message);
    });
  }

  // React 19 empties an uncontrolled form after a form action finishes, even when the action returned an error. To keep what the
  // person typed, the submit is sent by hand: the form has no "action" prop, so it is never reset.
  // React 19 vacía un formulario no controlado cuando termina la acción, incluso si devolvió un error. Para conservar lo escrito,
  // el envío se hace a mano: el formulario no tiene prop "action", así que nunca se reinicia.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    if (photoChoosing) {
      setPhotoWarn(true);
      setSectionOpen("foto", true);
      window.setTimeout(() => document.getElementById("sec-foto")?.scrollIntoView({ block: "center" }), 0);
      return;
    }
    if (submitter?.getAttribute("value") === "submit") {
      void checkThenSend(event.currentTarget, submitter, false);
      return;
    }
    void sendForm(event.currentTarget, submitter);
  }

  // The last step before the server. After a rejection, sending locks the profile until it is reviewed again: ask first, so a half-corrected profile is not sent by mistake.
  // El último paso antes del servidor. Tras un rechazo, enviar bloquea el perfil hasta que se revise de nuevo: se pregunta antes, para no enviar a medias por error.
  async function sendForm(form: HTMLFormElement, submitter: HTMLElement | null) {
    if (submitter?.getAttribute("value") === "submit" && lastRejection && !window.confirm("¿Ya corregiste todo lo que te pedimos? Después de enviar no podés cambiar nada hasta que lo revisemos.")) return;
    const data = withIntent(new FormData(form), submitter?.getAttribute("value") ?? null);
    setDirty(false);
    startTransition(() => action(data));
  }

  // "Enviar a revisión": first look for words that usually get a profile rejected in the headline, "about me" and each therapy description.
  // If there are some, nothing is sent yet: the person chooses "Corregir" or "Enviar igual" (they only flag the review, they never block it).
  // "Enviar a revisión": primero busca palabras que suelen hacer rechazar un perfil en la frase de presentación, "sobre mí" y la descripción de cada terapia.
  // Si hay, todavía no se envía nada: la persona elige "Corregir" o "Enviar igual" (solo marcan la revisión, nunca la bloquean).
  async function checkThenSend(form: HTMLFormElement, submitter: HTMLElement, skipCheck: boolean) {
    if (!skipCheck) {
      const texts = collectCheckedTexts(new FormData(form));
      if (texts.length > 0) {
        setTermsChecking(true);
        let result: CheckTermsResult = CHECK_FAILED;
        try { result = await checkGuarded(texts); } catch { /* the check only advises / el chequeo solo avisa */ }
        setTermsChecking(false);
        if (result.status === "ok" && result.flagged.length > 0) {
          setTermsWarning(result.flagged);
          return;
        }
      }
    }
    setTermsWarning(null);
    // window.confirm freezes the page: wait until the browser has painted the button again, or it stays on "Revisando…" behind the dialog.
    // window.confirm congela la página: se espera a que el navegador haya vuelto a pintar el botón, o queda en "Revisando…" detrás del cuadro.
    await nextPaint();
    await sendForm(form, submitter);
  }

  function handleFixTerms() {
    const first = termsWarning?.[0]?.field;
    setTermsWarning(null);
    if (!first) return;
    if (first === "headline" || first === "about") setSectionOpen("destacar", true);
    const slot = /^description_(\d+)$/.exec(first)?.[1];
    if (slot !== undefined) { setSectionOpen("terapias", true); setSlotOpen(Number(slot), true); }
    window.setTimeout(() => document.getElementById(first)?.focus(), 0);
  }

  function handleSendAnyway() {
    const form = formEl.current;
    const button = document.getElementById("btn-submit-review");
    if (form && button) void checkThenSend(form, button, true);
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}
      onChange={(event) => { setDirty(true); setTermsWarning(null); const form = event.currentTarget; window.setTimeout(() => checkMissing(form), 0); }}
      className="mt-6 grid gap-6" noValidate>
      {lastRejection && (
        <p role="note" className="rounded-lg border border-aviso-borde bg-aviso-fondo p-3 text-sm text-aviso-texto">
          Tu última revisión fue rechazada: {lastRejection}
        </p>
      )}

      {missing !== null && (
        <div className={`rounded-lg border p-3 text-sm ${doneCount === REQUIRED_SECTIONS.length && missing.other.length === 0 ? "border-ok-borde bg-ok-fondo text-ok-texto" : "border-aviso-borde bg-aviso-fondo text-aviso-texto"}`}>
          <p className="font-medium">
            {doneCount === REQUIRED_SECTIONS.length && missing.other.length === 0 ? "Tu perfil ya tiene lo necesario para enviarlo." : `Completaste ${doneCount} de ${REQUIRED_SECTIONS.length} secciones obligatorias.`}
          </p>
          {missing.other.length > 0 && (
            <ul className="mt-1 list-disc pl-5 font-medium text-aviso-texto">
              {missing.other.map((message) => <li key={message}>{message}</li>)}
            </ul>
          )}
          <p className="mt-1">Tocá cada sección para abrirla. Las marcadas «Obligatorio» hacen falta para enviar; lo demás es opcional.</p>
        </div>
      )}

      <Accordion {...sectionProps("datos")} title="Tus datos" required>
        <div className="grid gap-1">
          <label htmlFor="displayName" className={LABEL}>Nombre que se muestra</label>
          <input id="displayName" name="displayName" type="text" required maxLength={80} defaultValue={defaults.displayName}
            aria-invalid={invalid("displayName")} className={FIELD} />
        </div>
      </Accordion>

      <Accordion {...sectionProps("lugar")} title="Dónde atendés" required>
        <div className="grid gap-1">
          <label htmlFor="countryId" className={LABEL}>País</label>
          <select id="countryId" value={countryId ?? ""} className={FIELD}
            onChange={(event) => { setCountryId(event.target.value ? Number(event.target.value) : null); setRegionId(null); }}>
            <option value="">Elegí un país</option>
            {countries.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
        </div>
        <div className="grid gap-1">
          <label htmlFor="regionId" className={LABEL}>Región</label>
          <select id="regionId" name="regionId" value={regionId ?? ""} disabled={countryId === null} aria-invalid={invalid("regionId")} className={FIELD}
            onChange={(event) => setRegionId(event.target.value ? Number(event.target.value) : null)}>
            <option value="">Elegí una región</option>
            {regionOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
        </div>
        {!typedCity && (
          <div className="grid gap-1">
            <label htmlFor="cityId" className={LABEL}>Ciudad</label>
            <select key={regionId ?? "none"} id="cityId" name="cityId" defaultValue={defaults.cityId ?? ""} disabled={regionId === null} aria-invalid={invalid("cityId")} className={FIELD}>
              <option value="">Elegí una ciudad</option>
              {cityOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </div>
        )}
        {noCities ? (
          <input type="hidden" name="cityMissing" value="on" />
        ) : (
          <label className="flex items-start gap-3 text-tinta">
            <input type="checkbox" name="cityMissing" checked={cityMissing} onChange={(event) => setCityMissing(event.target.checked)} className="mt-1 h-5 w-5 accent-acento" />
            <span>Mi ciudad no está en la lista</span>
          </label>
        )}
        {typedCity && (
          <div className="grid gap-1">
            <label htmlFor="cityName" className={LABEL}>Escribí tu ciudad</label>
            <input id="cityName" name="cityName" type="text" maxLength={80} autoComplete={NO_AUTOFILL} defaultValue={missingCity?.cityName ?? ""}
              aria-describedby="cityName-help" aria-invalid={invalid("cityName")} className={FIELD} />
            <p id="cityName-help" className={HELP}>{noCities ? "Todavía no cargamos ciudades de esta región. Escribí la tuya: la agregamos nosotros. " : "La agregamos nosotros. "}Tu perfil se publica cuando la ciudad esté cargada; no frena tu alta.</p>
          </div>
        )}
        <div className="grid gap-1">
          <label htmlFor="zone" className={LABEL}>Zona o barrio (opcional)</label>
          <input id="zone" name="zone" type="text" maxLength={80} autoComplete={NO_AUTOFILL} defaultValue={defaults.zone} className={FIELD} />
        </div>
      </Accordion>

      <Accordion {...sectionProps("terapias")} title="Tus terapias y tarifas" required>
        <p className={HELP}>
          Elegí hasta {defaults.therapies.length} terapias. Para cada una marcá cómo la das: al menos una modalidad (presencial o a distancia) y un formato (individual o grupal). La duración y las tarifas son opcionales. Escribí solo números, por ejemplo 15000. &quot;Locales&quot; son quienes viven en el mismo país donde atendés. No prometas curas.
        </p>
        {/* Highlighted and at the TOP of the section, so it is found without scrolling through every therapy row. The checkbox has no
            name: it is not sent; only the text is (and only while the box is ticked, so unticking it clears the request).
            Resaltado y ARRIBA de la sección, para encontrarlo sin recorrer todas las filas de terapias. El tilde no tiene name: no se
            envía; solo se envía el texto (y solo mientras está tildado, así destildar borra el pedido). */}
        <div className="grid gap-3 rounded-xl border-2 border-acento bg-superficie p-4">
          <label className="flex items-start gap-3 font-medium text-tinta">
            <input type="checkbox" checked={suggestOpen} onChange={(event) => setSuggestOpen(event.target.checked)} className="mt-1 h-5 w-5 accent-acento" />
            <span>Mi terapia no está en la lista</span>
          </label>
          {suggestOpen && (
            <div className="grid gap-1">
              <label htmlFor="suggestedTherapy" className={LABEL}>Escribí el nombre de tu terapia</label>
              <input id="suggestedTherapy" name="suggestedTherapy" type="text" maxLength={LIMITS.suggestedTherapy} autoComplete={NO_AUTOFILL}
                defaultValue={defaults.suggestedTherapy} aria-describedby="suggestedTherapy-help" aria-invalid={invalid("suggestedTherapy")} className={FIELD} />
              <p id="suggestedTherapy-help" className={HELP}>
                Escribí solo el nombre (hasta 3, separadas por coma). Lo evaluamos y, si la agregamos, te avisamos para que la elijas. No se publica en tu perfil.
              </p>
            </div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {([["currencyOwn", "own_country", "own"], ["currencyOther", "other_countries", "other"]] as const).map(([name, audience, key]) => (
            <div key={name} className="grid gap-1">
              <label htmlFor={name} className={LABEL}>Moneda de la tarifa: {labelRateAudience(audience).toLowerCase()}</label>
              <select id={name} name={name} value={currencyIds[key]} onChange={(event) => setCurrencyIds((previous) => ({ ...previous, [key]: event.target.value }))} aria-invalid={invalid(name)} className={FIELD}>
                <option value="">Sin tarifa</option>
                {catalogs.currencies.map((currency) => <option key={currency.id} value={currency.id}>{currency.code}</option>)}
              </select>
            </div>
          ))}
        </div>
        {defaults.therapies.map((slot, index) => (
          <SlotBox key={index} title={`Terapia ${index + 1}`} tag={index === 0 ? "Obligatoria" : "Opcional"}
            name={catalogs.therapies.find((option) => option.id === missing?.slots[index]?.therapyId)?.name ?? null}
            status={slotStatus(index)}
            issues={missing?.slots[index]?.issues ?? []} open={openSlots[index] || slotsWithIssue.has(index)} onToggle={(open) => setSlotOpen(index, open)}>
            <div className="grid gap-1">
              <label htmlFor={`therapyId_${index}`} className={LABEL}>Terapia</label>
              <SearchableSelect id={`therapyId_${index}`} name={`therapyId_${index}`} options={catalogs.therapies}
                emptyLabel={index === 0 ? "Elegí una terapia" : "Ninguna"} listLabel="Terapias" defaultValue={String(slot.therapyId ?? "")}
                variant="plain" invalid={invalid(`therapyId_${index}`)} onSelect={() => setDirty(true)} />
            </div>
            <CountedText id={`description_${index}`} name={`description_${index}`} label="Descripción breve de esta terapia (opcional)" rows={3} max={LIMITS.therapyDescription} multiline={false}
              defaultValue={slot.description} invalid={invalid(`description_${index}`)}
              help="Qué técnicas usás o cómo es tu sesión. Se ve en tu perfil completo. Sin enlaces ni teléfonos." />
            <CheckGroup legend="Modo de atención de esta terapia" name={`serviceModes_${index}`} options={catalogs.serviceModes} selected={slot.serviceModes} label={labelServiceMode} />
            <CheckGroup legend="Formato de sesión de esta terapia" name={`sessionFormats_${index}`} options={catalogs.sessionFormats} selected={slot.sessionFormats} label={labelSessionFormat} />
            <div className="grid gap-1">
              <label htmlFor={`minutes_${index}`} className={LABEL}>Duración de la sesión, en minutos (opcional)</label>
              <input id={`minutes_${index}`} name={`minutes_${index}`} type="text" inputMode="numeric" maxLength={3} autoComplete={NO_AUTOFILL} defaultValue={slot.minutes}
                aria-invalid={invalid(`minutes_${index}`)} className={FIELD} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <label htmlFor={`rateOwn_${index}`} className={LABEL}>Tarifa para pacientes locales{currencyCode(currencyIds.own) ? `, en ${currencyCode(currencyIds.own)}` : ""} (opcional)</label>
                <div className="relative">
                  <CurrencyBadge code={currencyCode(currencyIds.own)} />
                  <input id={`rateOwn_${index}`} name={`rateOwn_${index}`} type="text" inputMode="decimal" maxLength={16} autoComplete={NO_AUTOFILL} defaultValue={slot.rateOwn}
                    aria-describedby={currencyCode(currencyIds.own) ? undefined : `rateOwn_${index}-help`} aria-invalid={invalid(`rateOwn_${index}`)} className={`${FIELD} pl-16`} />
                </div>
                {!currencyCode(currencyIds.own) && <p id={`rateOwn_${index}-help`} className={HELP}>Primero elegí la moneda, arriba.</p>}
              </div>
              <div className="grid gap-1">
                <label htmlFor={`rateOther_${index}`} className={LABEL}>Tarifa para pacientes del exterior{currencyCode(currencyIds.other) ? `, en ${currencyCode(currencyIds.other)}` : ""} (opcional)</label>
                <div className="relative">
                  <CurrencyBadge code={currencyCode(currencyIds.other)} />
                  <input id={`rateOther_${index}`} name={`rateOther_${index}`} type="text" inputMode="decimal" maxLength={16} autoComplete={NO_AUTOFILL} defaultValue={slot.rateOther}
                    aria-describedby={currencyCode(currencyIds.other) ? undefined : `rateOther_${index}-help`} aria-invalid={invalid(`rateOther_${index}`)} className={`${FIELD} pl-16`} />
                </div>
                {!currencyCode(currencyIds.other) && <p id={`rateOther_${index}-help`} className={HELP}>Primero elegí la moneda, arriba.</p>}
              </div>
            </div>
          </SlotBox>
        ))}
      </Accordion>

      <Accordion {...sectionProps("idiomas")} title="Idiomas" required>
        <CheckGroup legend="Idiomas de atención" name="languages" options={catalogs.languages} selected={defaults.languages} label={labelLanguage} />
      </Accordion>

      <Accordion {...sectionProps("contacto")} title="Cómo te contactan" required>
        <p className={HELP}><strong>Alcanza con una forma de contacto</strong>: teléfono, mail, web o una red social. Tu teléfono y tu mail solo se muestran cuando alguien aprieta &quot;Ver contacto&quot;. La web y tus redes son públicas.</p>
        <div className="grid gap-1">
          <label htmlFor="phone" className={LABEL}>Teléfono (opcional)</label>
          {/* ISO code of the chosen country: lets the server complete an Argentine number written in national format. / Código ISO del país elegido: deja que el servidor complete un número argentino escrito en formato nacional. */}
          <input type="hidden" name="phoneCountryIso" value={countries.find((option) => option.id === countryId)?.isoCode ?? ""} />
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40}
            defaultValue={defaults.phone} aria-invalid={invalid("phone")} className={FIELD} />
        </div>
        <label className="flex items-center gap-3 text-tinta">
          <input type="checkbox" name="phoneWhatsapp" defaultChecked={defaults.phoneWhatsapp} className="h-5 w-5 accent-acento" />
          Atiendo WhatsApp en este número
        </label>
        <p className={HELP}>Para que aparezca el botón de WhatsApp, escribí el número con + y el código de país, por ejemplo +54 298 4000000. Si es de Argentina, el 9 lo agregamos nosotros.</p>
        <div className="grid gap-1">
          <label htmlFor="email" className={LABEL}>Mail de contacto (opcional)</label>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={254}
            defaultValue={defaults.email} aria-invalid={invalid("email")} className={FIELD} />
        </div>
        <div className="grid gap-1">
          <label htmlFor="website" className={LABEL}>Página web (opcional)</label>
          <input id="website" name="website" type="url" inputMode="url" maxLength={300}
            defaultValue={defaults.website} aria-invalid={invalid("website")} className={FIELD} />
        </div>
        <div className="grid gap-1">
          <label htmlFor="instagram" className={LABEL}>Instagram (opcional)</label>
          <input id="instagram" name="instagram" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={80}
            defaultValue={defaults.instagram} aria-describedby="instagram-help" aria-invalid={invalid("instagram")} className={FIELD} />
          <p id="instagram-help" className={HELP}>Solo tu usuario, por ejemplo ana.terapias. Es público: lo ve cualquiera en tu perfil.</p>
        </div>
        <div className="grid gap-1">
          <label htmlFor="facebook" className={LABEL}>Facebook (opcional)</label>
          <input id="facebook" name="facebook" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={300}
            defaultValue={defaults.facebook} aria-describedby="facebook-help" aria-invalid={invalid("facebook")} className={FIELD} />
          <p id="facebook-help" className={HELP}>El enlace de tu página o perfil, por ejemplo facebook.com/anaterapias.</p>
        </div>
        <div className="grid gap-1">
          <label htmlFor="tiktok" className={LABEL}>TikTok (opcional)</label>
          <input id="tiktok" name="tiktok" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={300}
            defaultValue={defaults.tiktok} aria-describedby="tiktok-help" aria-invalid={invalid("tiktok")} className={FIELD} />
          <p id="tiktok-help" className={HELP}>Tu usuario o el enlace de tu perfil, por ejemplo @ana.terapias.</p>
        </div>
        <div className="grid gap-1">
          <label htmlFor="youtube" className={LABEL}>YouTube (opcional)</label>
          <input id="youtube" name="youtube" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={300}
            defaultValue={defaults.youtube} aria-describedby="youtube-help" aria-invalid={invalid("youtube")} className={FIELD} />
          <p id="youtube-help" className={HELP}>Tu @canal o el enlace de tu canal, por ejemplo youtube.com/@anaterapias.</p>
        </div>
      </Accordion>

      <Accordion {...sectionProps("foto")} title="Tu foto" required={false}>
        <PhotoField initialNew={defaults.photoNew} initialRemove={defaults.photoRemove} initialPreviewUrl={pendingPhotoUrl} liveUrl={livePhotoUrl} lost={photoLost} onChoosing={handlePhotoChoosing} warn={photoWarn} onEdit={() => setDirty(true)} />
      </Accordion>

      <Accordion {...sectionProps("destacar")} title="Para destacar tu perfil" required={false}>
        <p className={HELP}>
          Frase de presentación, «sobre mí» y año de inicio. No hacen falta para enviar. Si los dejás para después, los sumás cuando tu perfil ya esté publicado (cada cambio se revisa).
        </p>
        <div className="grid gap-4">
        <div className="grid gap-1">
          <label htmlFor="headline" className={LABEL}>Frase de presentación (opcional)</label>
          <textarea id="headline" name="headline" rows={3} maxLength={280} defaultValue={defaults.headline}
            aria-describedby="headline-help" aria-invalid={invalid("headline")} className={FIELD} />
          <p id="headline-help" className={HELP}>Hasta 280 caracteres. No prometas curas ni hables de enfermedades.</p>
        </div>
        <CountedText id="about" name="about" label="Sobre mí (opcional)" rows={8} max={LIMITS.about} multiline defaultValue={defaults.about}
          invalid={invalid("about")}
          help="Contá tu formación y tu manera de trabajar, en tus palabras. Se ve solo en tu perfil completo. Sin enlaces, mails, @usuarios ni teléfonos: para eso están los campos de contacto. No prometas curas ni hables de enfermedades." />
        <div className="grid gap-1">
          <label htmlFor="practiceStartYear" className={LABEL}>Año en que empezaste a trabajar como terapeuta, en cualquier terapia (opcional)</label>
          <input id="practiceStartYear" name="practiceStartYear" type="number" inputMode="numeric" min={1900} max={2100} autoComplete={NO_AUTOFILL}
            defaultValue={defaults.practiceStartYear} aria-invalid={invalid("practiceStartYear")} className={FIELD} />
        </div>
        </div>
      </Accordion>

      {/* always reachable: the buttons stay at the bottom of the screen while there is something unsent / siempre a mano: los botones quedan al pie mientras haya algo sin enviar */}
      <div className="sticky bottom-0 -mx-2 grid gap-2 border-t border-linea bg-fondo px-2 py-3">
        {blockMessage !== "" && (
          <div role="alert" className="grid gap-2 rounded-lg border border-peligro-borde bg-peligro-fondo p-2 text-sm font-medium text-peligro-texto">
            <p>No se pudo avanzar. {blockMessage}</p>
            {photoWarn && photoChoosing && (
              <button type="button" onClick={() => document.getElementById("sec-foto")?.scrollIntoView({ block: "center" })}
                className={SECONDARY}>
                Ir a la foto
              </button>
            )}
            {state.status === "error" && blockMessage === STALE_MESSAGE && (
              <button type="button" onClick={() => window.location.reload()} className={SECONDARY}>
                Recargar la página
              </button>
            )}
          </div>
        )}
        {blockMessage === "" && (dirty || state.status === "error") && (
          <p role="status" className="rounded-lg border border-aviso-borde bg-aviso-fondo p-2 text-sm text-aviso-texto">
            Tenés cambios sin enviar. Seguí corrigiendo todo lo que quieras y, cuando termines, apretá «Enviar a revisión». Si salís de esta pantalla antes, se pierden.
          </p>
        )}
        {termsWarning !== null && (
          <div role="alert" className="grid gap-2 rounded-lg border border-aviso-borde bg-aviso-fondo p-3 text-sm text-aviso-texto">
            <p className="font-medium">Antes de enviar: encontramos palabras que suelen hacer rechazar un perfil, porque suenan a promesa de cura o de tratamiento de enfermedades.</p>
            <ul className="list-disc pl-5">
              {termsWarning.map((item) => <li key={item.field}>{fieldLabel(item.field)}: {item.terms.join(", ")}</li>)}
            </ul>
            <p>Podés corregirlas o enviar igual: una persona lo revisa y puede pedirte cambios.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleFixTerms} className={PRIMARY}>Corregir</button>
              <button type="button" onClick={handleSendAnyway} disabled={pending || termsChecking} className={SECONDARY}>Enviar igual</button>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <button type="submit" name="intent" value="save" disabled={pending}
            className={SECONDARY}>
            {pending ? "Guardando…" : "Guardar y seguir"}
          </button>
          <button type="submit" name="intent" value="exit" disabled={pending}
            className={SECONDARY}>
            {pending ? "Guardando…" : "Guardar y volver"}
          </button>
          <button id="btn-submit-review" type="submit" name="intent" value="submit" disabled={pending || termsChecking}
            className={`col-span-2 ${PRIMARY}`}>
            {pending ? "Enviando…" : termsChecking ? "Revisando…" : "Enviar a revisión"}
          </button>
          {/* the preview shows what is SAVED: it is off while there is something unsaved or a picture waiting to be uploaded / la vista previa muestra lo GUARDADO: está apagada mientras haya algo sin guardar o una imagen sin subir */}
          {dirty || state.status === "error" || photoChoosing || pending ? (
            <button type="button" disabled className={`col-span-2 ${SECONDARY}`}>
              Ver vista previa (guardá primero)
            </button>
          ) : (
            <Link href="/mi-perfil/vista-previa" target="_blank" rel="noopener noreferrer" className={`col-span-2 ${SECONDARY}`}>
              Ver vista previa<span className="sr-only"> (se abre en otra pestaña)</span>
            </Link>
          )}
          {(hasDraft || dirty) && (
            <button type="button" onClick={handleDiscard} disabled={pending || discarding}
              className={`col-span-2 ${SECONDARY}`}>
              {discarding ? "Descartando…" : "Descartar cambios"}
            </button>
          )}
        </div>
        {discardError && <p role="alert" className="text-peligro-texto">{discardError}</p>}
        {state.status !== "error" && (
          <p role="status" aria-live="polite" className="text-tinta">
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
