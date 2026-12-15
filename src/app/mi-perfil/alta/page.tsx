// Sign-up form for a logged-in person who has no therapist account yet. If they already have one, go to the profile.
// Formulario de alta para una persona ingresada que todavía no tiene cuenta de terapeuta. Si ya la tiene, va al perfil.

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LegalReviewNotice } from "@/components/legal-document";
import { requirePassword } from "@/lib/auth/password-gate";
import { createServerSupabase } from "@/lib/supabase/server-client";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Crear mi perfil", robots: { index: false } };

async function Gate() {
  await connection();
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/ingresar");
  await requirePassword(supabase);
  const { data: person, error } = await supabase.from("people").select("id").eq("auth_user_id", auth.user.id).maybeSingle();
  if (error) throw new Error(`Could not read the account / No se pudo leer la cuenta: ${error.message}`);
  // Only a person who already HAS a profile goes back: a person without one (for example an administrator) can complete the sign-up.
  // Solo vuelve a /mi-perfil quien YA TIENE perfil: una persona sin perfil (por ejemplo un administrador) puede completar el alta.
  if (person) {
    const profile = await supabase.from("therapist_profiles").select("id").eq("person_id", person.id).maybeSingle();
    if (profile.error) throw new Error(`Could not read the profile / No se pudo leer el perfil: ${profile.error.message}`);
    if (profile.data) redirect("/mi-perfil");
  }
  return <RegisterForm suggestedName="" />;
}

export default function RegisterPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-tinta">Crear mi perfil de terapeuta</h1>
      <p className="mt-2 text-apagado">
        Es gratis. Tu perfil se publica recién después de que lo revisemos.
      </p>
      <section aria-labelledby="alta-need" className="mt-4 rounded-xl border border-campo bg-superficie p-4">
        <h2 id="alta-need" className="font-medium text-tinta">Para enviar tu perfil vas a necesitar</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-apagado">
          <li>El nombre con el que querés que te encuentren.</li>
          <li>Dónde atendés (país, región y ciudad).</li>
          <li>Al menos una terapia, indicando cómo atendés: presencial o a distancia, individual o grupal.</li>
          <li>Los idiomas en los que atendés.</li>
          <li>Al menos un medio de contacto: teléfono, mail, red social o web.</li>
        </ul>
        <p className="mt-2 text-sm text-apagado">La foto, «sobre mí», la descripción de cada terapia y las tarifas son opcionales. Podés guardar un borrador y seguir después.</p>
      </section>
      <div className="mt-4"><LegalReviewNotice /></div>
      <Suspense fallback={<p className="mt-4 text-apagado">Cargando…</p>}>
        <Gate />
      </Suspense>
    </main>
  );
}
