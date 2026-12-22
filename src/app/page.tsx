import Link from "next/link";
import { HealthNotice } from "@/components/health-notice";
import { HeroStar } from "@/components/hero-star";
import { SacredGeometry } from "@/components/sacred-geometry";
import { SiteHeader } from "@/components/site-header";
import { BRAND_NAME } from "@/lib/brand";
import { siteJsonLd } from "@/lib/seo-schema";
import { SITE_NAME, SITE_SLOGAN } from "@/lib/site";

export default function Home() {
  return (
    <>
      <SiteHeader hideTherapistLink />
      {/* Data for search engines (name and publisher only). < is escaped so the text can never close the tag. / Datos para buscadores (solo nombre y editor). Se escapa < para que el texto nunca cierre la etiqueta. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd()).replace(/</g, "\\u003c") }} />
      <main className="relative flex flex-1 flex-col items-center overflow-hidden px-6 pb-20 pt-6 text-center">
        <SacredGeometry className="pointer-events-none absolute left-1/2 top-0 w-[min(150vw,1100px)] -translate-x-1/2 text-oro opacity-25" />
        <div className="relative z-10 flex flex-col items-center">
          <HeroStar />
          <p className="mt-6 text-base font-medium text-acento sm:mt-10">
            Directorio gratuito de terapias holísticas
          </p>
          <h1 className="mt-2 font-display text-5xl font-semibold leading-none tracking-tight text-tinta sm:text-7xl lg:text-8xl">
            {SITE_NAME}
          </h1>
          <p className="mt-2 text-base text-apagado">Un proyecto de {BRAND_NAME}</p>
          <p className="mt-5 max-w-2xl font-display text-2xl font-medium leading-snug text-tinta sm:mt-8 sm:text-3xl">
            {SITE_SLOGAN}
          </p>
          <p className="mt-4 max-w-xl text-lg text-apagado max-sm:order-1">
            Elegí una terapia y una zona. Te mostramos terapeutas y su contacto. Sin cuenta y sin costo.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 sm:mt-8">
            <Link
              href="/buscar"
              className="inline-flex min-h-12 items-center rounded-full bg-boton px-7 text-base font-semibold text-boton-texto hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
            >
              Buscar terapeuta
            </Link>
            <Link
              href="/terapias"
              className="inline-flex min-h-12 items-center rounded-full border border-tinta px-7 text-base font-semibold text-tinta hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
            >
              Terapias
            </Link>
            <Link
              href="/ingresar"
              className="inline-flex min-h-12 items-center rounded-full border border-tinta px-7 text-base font-semibold text-tinta hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
            >
              Soy terapeuta
            </Link>
          </div>
          <p className="mt-4 max-w-xl text-base text-apagado max-sm:order-1">
            Sumarte es gratis. Para armar tu perfil tené a mano tus terapias, dónde atendés y un medio de contacto. Revisamos cada perfil antes de publicarlo.
          </p>
          <section aria-labelledby="que-es" className="mt-12 max-w-2xl max-sm:order-1">
            <h2 id="que-es" className="font-display text-2xl font-semibold text-tinta">
              Qué es {SITE_NAME}
            </h2>
            <p className="mt-3 text-base text-apagado">
              {SITE_NAME} es un directorio gratuito de terapeutas holísticos de Latinoamérica y España. Elegís una terapia y una zona (país, región o ciudad) y ves los terapeutas con su forma de contacto, sin crear una cuenta.
            </p>
            <p className="mt-3 text-base text-apagado">
              Solo creamos la conexión: no damos turnos, no cobramos y no guardamos datos de salud. Cada perfil se revisa antes de publicarse.
            </p>
          </section>
          <HealthNotice className="mt-12 max-w-2xl max-sm:order-2" />
        </div>
      </main>
    </>
  );
}
