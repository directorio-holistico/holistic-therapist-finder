// Public profile of a therapist. Everything the patient needs to know about the therapist, therapy by therapy. The phone and
// the mail are NOT in the page: they come only through the "Ver contacto" button (ADR-0003). The look lives in profile-view.tsx.
// Perfil público de un terapeuta. Todo lo que el paciente necesita saber, terapia por terapia. El teléfono y el mail NO
// están en la página: llegan solo con el botón "Ver contacto" (ADR-0003). El aspecto vive en profile-view.tsx.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { HealthNotice } from "@/components/health-notice";
import { SiteHeader } from "@/components/site-header";
import { getPublicEnv } from "@/lib/env";
import { loadPublicProfile } from "@/lib/profile-detail";
import { PROFILE_FALLBACK_TITLE, profileMetadata } from "@/lib/profile-meta";
import { createAnonClient } from "@/lib/supabase/anon-client";
import { ProfileSkeleton } from "./profile-skeleton";
import { ProfileView } from "./profile-view";

type PageProps = { params: Promise<{ id: string }> };

// One database read per request, shared by the share preview (metadata) and the page itself.
// Una sola lectura de la base por pedido, compartida entre la vista previa al compartir (metadata) y la página.
const loadProfile = cache((id: string) => loadPublicProfile(createAnonClient(), id));

// Title, description and photo of each profile, so a shared link shows who it is. A missing or hidden profile gets a generic title and no indexing;
// a database failure must not break the page head, so it falls back to the same generic title.
// Título, descripción y foto de cada perfil, para que un enlace compartido muestre de quién es. Un perfil inexistente u oculto lleva título genérico y sin indexar;
// una falla de la base no debe romper el encabezado de la página, por eso cae en el mismo título genérico.
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const profile = await loadProfile(id);
    if (!profile) return { title: PROFILE_FALLBACK_TITLE, robots: { index: false } };
    return profileMetadata(profile, getPublicEnv().supabaseUrl);
  } catch {
    return { title: PROFILE_FALLBACK_TITLE };
  }
}

async function ProfileContent({ params }: PageProps) {
  const { id } = await params;
  const profile = await loadProfile(id);
  if (!profile) notFound();
  return <ProfileView profile={profile} />;
}

export default function ProfilePage({ params }: PageProps) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <p className="mb-4">
          <Link className="text-sm text-apagado underline hover:text-tinta" href="/buscar">← Volver a la búsqueda</Link>
        </p>
        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileContent params={params} />
        </Suspense>
        <HealthNotice className="mt-10" />
      </main>
    </>
  );
}
