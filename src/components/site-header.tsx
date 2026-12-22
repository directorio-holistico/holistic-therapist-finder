import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AccountPlaceholder, HeaderAccount } from "@/components/header-account";
import { ThemeToggle } from "@/components/theme-toggle";
import { SITE_NAME } from "@/lib/site";

export function SiteHeader({ hideTherapistLink = false }: { hideTherapistLink?: boolean } = {}) {
  return (
    <header className="relative z-10 flex items-center justify-between gap-2 px-4 py-4 sm:gap-4 sm:px-8">
      <Link href="/" aria-label={`${SITE_NAME}, inicio`} className="flex min-h-11 shrink-0 items-center gap-2 rounded-md sm:gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento">
        <Image src="/brand/estrella-claro.webp" alt="" width={40} height={40} className="size-10 dark:hidden" />
        <Image src="/brand/estrella-oscuro.webp" alt="" width={40} height={40} className="hidden size-10 dark:block" />
        {/* On narrow phones the name is hidden so the account buttons never overlap it; the star and the aria-label still name the site. / En celulares angostos el nombre se oculta para que los botones de cuenta no lo pisen; la estrella y el aria-label siguen nombrando el sitio. */}
        <span className="hidden whitespace-nowrap font-display text-lg font-semibold text-tinta min-[520px]:inline sm:text-xl">{SITE_NAME}</span>
      </Link>
      <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-4">
        <Link href="/buscar" className="hidden min-h-11 items-center rounded-md px-3 font-medium text-tinta hover:underline sm:inline-flex focus-visible:outline-2 focus-visible:outline-acento">
          Buscar
        </Link>
        {/* the session is read on the server inside Suspense: the rest of the page stays static / la sesión se lee en el servidor dentro de Suspense: el resto de la página sigue estática */}
        <Suspense fallback={<AccountPlaceholder />}>
          <HeaderAccount hideTherapistLink={hideTherapistLink} />
        </Suspense>
        <ThemeToggle />
      </nav>
    </header>
  );
}
