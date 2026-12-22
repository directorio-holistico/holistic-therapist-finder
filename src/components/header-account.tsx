// The account part of the public header: tells a logged-in person that they are logged in, and gives them a way out.
// It does NOT ask Supabase anything: it only looks at whether the session cookie is there. Reading the session on a public page could
// refresh it without being able to save the new cookie (public pages do not go through proxy.ts), which would log the person out.
// So this only shows links; /mi-perfil and /admin still check the real session on the server, as before.
// La parte de cuenta del encabezado público: avisa a quien está ingresado que lo está, y le da una salida.
// NO le pregunta nada a Supabase: solo mira si está la cookie de sesión. Leer la sesión en una página pública podría renovarla sin poder
// guardar la cookie nueva (las páginas públicas no pasan por proxy.ts), y eso cerraría la sesión. Por eso solo muestra enlaces;
// /mi-perfil y /admin siguen verificando la sesión real en el servidor, como antes.

import { cookies } from "next/headers";
import Link from "next/link";
import { signOut } from "@/app/mi-perfil/actions";
import { hasSessionCookie } from "@/lib/auth/session-cookie";
import { buttonClass } from "@/components/button-styles";

const BUTTON = buttonClass("secondary", { compact: true, extra: "whitespace-nowrap" });

// What a visitor without a session sees (once the server has read the cookie).
// Lo que ve un visitante sin sesión (una vez que el servidor leyó la cookie).
export function LoggedOutLink() {
  return (
    <Link href="/ingresar" className={BUTTON}>
      Soy terapeuta
    </Link>
  );
}

// The Suspense fallback while the server reads the session cookie. It must NOT say "Soy terapeuta": a logged-in person would see the wrong
// text for a moment. It keeps the button's size (so nothing jumps) but shows nothing and is hidden from screen readers and the keyboard.
// El respaldo de Suspense mientras el servidor lee la cookie de sesión. NO debe decir "Soy terapeuta": una persona ya ingresada vería el
// texto equivocado un instante. Mantiene el tamaño del botón (así nada salta) pero no muestra nada y se oculta a lectores de pantalla y teclado.
export function AccountPlaceholder() {
  return (
    <span aria-hidden="true" className={`${BUTTON} invisible`}>
      Soy terapeuta
    </span>
  );
}

// `hideTherapistLink`: the home page already has a big "Soy terapeuta" button, so there the logged-out link is left out of the header. A logged-in person still sees "Mi cuenta" and "Salir".
// `hideTherapistLink`: el inicio ya tiene un botón grande "Soy terapeuta", así que ahí se omite el enlace sin sesión del encabezado. Quien tiene sesión sigue viendo "Mi cuenta" y "Salir".
export async function HeaderAccount({ hideTherapistLink = false }: { hideTherapistLink?: boolean }) {
  const store = await cookies();
  if (!hasSessionCookie(store.getAll().map((cookie) => cookie.name))) return hideTherapistLink ? null : <LoggedOutLink />;
  return (
    <>
      <Link href="/mi-perfil" className={BUTTON}>
        Mi cuenta
      </Link>
      <form action={signOut}>
        <button type="submit" className="inline-flex min-h-11 items-center rounded-md px-3 font-medium text-tinta hover:underline focus-visible:outline-2 focus-visible:outline-acento">
          Salir
        </button>
      </form>
    </>
  );
}
