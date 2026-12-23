import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs, { JsonLd } from "@/components/Breadcrumbs";
import ClientEffects from "@/components/ClientEffects";
import { SITE_URL, LEGAL_LOCATION } from "@/lib/content";

const PAGE_URL = `${SITE_URL}/carlos-eden-lingan-borja/`;

export const metadata: Metadata = {
  title:
    "Carlos Eden Lingan Borja (Charlie Lingan) | Propietario de ArreglaTuDepa.com",
  description:
    "Información oficial de propiedad, dirección editorial y contacto de arreglatudepa.com: CARLOS EDEN LINGAN BORJA (Charlie Lingan), trayectoria empresarial y transparencia E-E-A-T.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "profile",
    locale: "es_US",
    url: PAGE_URL,
    title:
      "Carlos Eden Lingan Borja (Charlie Lingan) – Propietario de ArreglaTuDepa.com",
    description:
      "Titular legal, dirección editorial y canal oficial de contacto de ArreglaTuDepa.com.",
  },
};

const profileSchema = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: PAGE_URL,
  name: "Carlos Eden Lingan Borja (Charlie Lingan) – Propietario de ArreglaTuDepa.com",
  inLanguage: "es",
  mainEntity: {
    "@type": "Person",
    name: "Carlos Eden Lingan Borja",
    alternateName: "Charlie Lingan",
    email: "info@charlielingan.com",
    url: "https://charlielingan.com",
    sameAs: ["https://charlielingan.com"],
    jobTitle:
      "Fundador, Propietario y Director Editorial de ArreglaTuDepa.com",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Lima",
      addressCountry: "PE",
    },
  },
};

export default function CarlosEdenLinganBorjaPage() {
  return (
    <>
      <JsonLd data={profileSchema} />
      <Header />
      <main className="pt-[68px]">
        {/* Variante 3: Encabezado luminoso estilo taller técnico con resumen en barra */}
        <section className="relative overflow-hidden border-b border-[var(--line)] bg-gradient-to-b from-fxsky via-white to-white">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-fxlime/15 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-prune/10 blur-3xl" />
          <div className="wrap relative py-12 sm:py-16">
            <Breadcrumbs
              items={[
                {
                  name: "Carlos Eden Lingan Borja",
                  href: "/carlos-eden-lingan-borja/",
                },
              ]}
            />
            <div className="mt-6 max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-fxblue/25 bg-fxcream px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-fxbluedeep">
                Titular Verificado · Dirección Editorial · E-E-A-T
              </span>
              <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-fxink sm:text-5xl">
                CARLOS EDEN LINGAN BORJA
              </h1>
              <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
                Más conocido como{" "}
                <strong className="text-fxink">Charlie Lingan</strong> —
                fundador, propietario legal y responsable editorial de{" "}
                <strong className="text-fxink">arreglatudepa.com</strong>.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-fxbluedeep">
                  Titularidad Legal
                </p>
                <p className="mt-1 font-display text-sm font-bold text-fxink">
                  Propietario y Director Editorial
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Domicilio operativo: {LEGAL_LOCATION}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-prune">
                  Marco Normativo
                </p>
                <p className="mt-1 font-display text-sm font-bold text-fxink">
                  AdSense · Amazon Associates · E-E-A-T
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Transparencia editorial y divulgación de afiliados
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-xs">
                <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                  Enfoque del Sitio
                </p>
                <p className="mt-1 font-display text-sm font-bold text-fxink">
                  Herramientas y Compatibilidad Real
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  DEWALT, Bosch, Makita y BLACK+DECKER en Amazon EE. UU.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bloque 1: Propiedad y propósito real en dos tarjetas paralelas */}
        <section className="wrap py-12">
          <div className="grid gap-8 lg:grid-cols-2">
            <article className="card card-static p-7 sm:p-8">
              <span className="eyebrow">Identidad y Cumplimiento</span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-fxink">
                Quién respalda ArreglaTuDepa.com
              </h2>
              <div className="mt-4 space-y-4 text-[0.98rem] leading-relaxed text-[#334155]">
                <p>
                  El dominio <strong>arreglatudepa.com</strong> es propiedad
                  exclusiva de{" "}
                  <strong>
                    CARLOS EDEN LINGAN BORJA, más conocido como Charlie Lingan
                  </strong>
                  . Como fundador y director editorial del proyecto, superviso
                  directamente los criterios de investigación, la verificación
                  técnica de fichas y la claridad de las recomendaciones
                  publicadas en este portal.
                </p>
                <p>
                  Esta página declara públicamente la responsabilidad del sitio
                  conforme a los lineamientos de{" "}
                  <strong>Google AdSense</strong>, las exigencias de
                  transparencia del{" "}
                  <strong>
                    Acuerdo Operativo de Amazon Afiliados (Amazon Associates
                    Operating Agreement)
                  </strong>{" "}
                  y los estándares de calidad editorial <strong>E-E-A-T</strong>{" "}
                  de Google, para que cada lector sepa exactamente quién escribe,
                  verifica y responde detrás del contenido.
                </p>
              </div>
            </article>

            <article className="card card-static p-7 sm:p-8">
              <span className="eyebrow">Propósito Técnico</span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-fxink">
                Por qué creamos esta guía de herramientas en español
              </h2>
              <div className="mt-4 space-y-4 text-[0.98rem] leading-relaxed text-[#334155]">
                <p>
                  Comprar un taladro, un destornillador eléctrico o un kit de
                  bricolaje en Amazon Estados Unidos desde habla hispana suele
                  generar errores costosos: adquirir una herramienta{" "}
                  <em>bare tool</em> sin batería ni cargador, confundir
                  plataformas de 12V, 18V y 20V MAX, o elegir brocas que no
                  sirven para concreto, drywall o melamina.
                </p>
                <p>
                  <strong>ArreglaTuDepa.com</strong> existe para resolver esas
                  dudas antes de pagar: comparamos modelos reales de{" "}
                  <strong>DEWALT, Bosch, Makita y BLACK+DECKER</strong> según el
                  presupuesto y el tipo de reparación doméstica, verificando
                  compatibilidad de baterías, cargadores, mandriles, brocas y
                  puntas para que cada compra ahorre tiempo, dinero y
                  devoluciones innecesarias.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Bloque 2: Banda horizontal oscura de trayectoria empresarial */}
        <section className="wrap pb-12">
          <div className="relative overflow-hidden rounded-3xl bg-[#0f172a] p-8 text-white sm:p-10">
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-fxblue/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-prune/20 blur-3xl" />
            <div className="relative">
              <div className="max-w-3xl">
                <p className="text-xs font-bold uppercase tracking-wider text-fxlime">
                  Trayectoria Empresarial y Credenciales
                </p>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Emprendedor digital y constructor de marcas consolidadas
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                  La visión detrás de ArreglaTuDepa.com se apoya en una
                  trayectoria empresarial enfocada en comercio electrónico,
                  proyectos digitales útiles para el consumidor y desarrollo de
                  marcas reales. Entre las referencias que respaldan el
                  recorrido profesional de Charlie Lingan destacan tres firmas
                  consolidadas:
                </p>
              </div>

              <div className="mt-7 grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-5">
                  <span className="inline-block rounded-full bg-fxlime/20 px-3 py-1 text-xs font-bold text-fxlime">
                    Marca de Trayectoria
                  </span>
                  <h3 className="mt-3 font-display text-xl font-extrabold text-white">
                    You Minox
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/70">
                    Iniciativa consolidada orientada al desarrollo comercial,
                    posicionamiento de marca y operación digital enfocada en
                    calidad y confianza del cliente.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-5">
                  <span className="inline-block rounded-full bg-prune/25 px-3 py-1 text-xs font-bold text-sky-300">
                    Marca de Trayectoria
                  </span>
                  <h3 className="mt-3 font-display text-xl font-extrabold text-white">
                    Venzzio
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/70">
                    Proyecto empresarial con identidad propia que refleja
                    experiencia directa en gestión de productos, marca y
                    comercialización en mercados competitivos.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/12 bg-white/[0.05] p-5">
                  <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                    Marca de Trayectoria
                  </span>
                  <h3 className="mt-3 font-display text-xl font-extrabold text-white">
                    Proflimsa
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/70">
                    Referencia comercial ligada a estándares operativos y
                    soluciones prácticas que respaldan el enfoque riguroso de
                    cada proyecto dirigido por el titular.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bloque 3: Contacto oficial directo + enlace oficial único dofollow */}
        <section className="wrap pb-10">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="card card-static p-7 sm:p-8">
              <span className="eyebrow">Canal Oficial de Atención</span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-fxink">
                Contacto directo con el titular
              </h2>
              <p className="mt-3 text-[0.98rem] leading-relaxed text-[#334155]">
                Si tienes preguntas sobre compatibilidad de baterías o
                herramientas, quieres sugerir una comparativa, avisar sobre una
                corrección editorial o enviar una consulta comercial o legal,
                puedes escribir directamente a nuestro correo oficial:
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <a
                  href="mailto:info@charlielingan.com"
                  className="btn btn-buy text-sm"
                >
                  info@charlielingan.com
                </a>
                <span className="text-xs text-[var(--muted)]">
                  Atención directa del titular ({LEGAL_LOCATION})
                </span>
              </div>
            </div>

            <div className="card card-static border-fxblue/30 bg-gradient-to-br from-fxcream/45 via-white to-white p-7 sm:p-8">
              <span className="eyebrow">Sitio Personal del Fundador</span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-fxink">
                Ecosistema digital de Charlie Lingan
              </h2>
              <p className="mt-3 text-[0.98rem] leading-relaxed text-[#334155]">
                Para consultar información biográfica completa, iniciativas
                empresariales actuales y otros portales especializados que
                desarrollo de forma independiente, puedes visitar{" "}
                <a
                  href="https://charlielingan.com"
                  className="font-bold text-fxbluedeep underline decoration-fxblue/45 underline-offset-4 hover:text-fxblue"
                >
                  charlielingan.com
                </a>{" "}
                como punto de referencia central sobre mi actividad digital y
                editorial.
              </p>
              <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold text-fxbluedeep">
                <Link href="/politica-editorial/" className="hover:underline">
                  Política editorial →
                </Link>
                <Link
                  href="/divulgacion-de-afiliados/"
                  className="hover:underline"
                >
                  Divulgación de afiliados →
                </Link>
                <Link href="/aviso-legal/" className="hover:underline">
                  Aviso legal →
                </Link>
                <Link href="/contacto/" className="hover:underline">
                  Contacto →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ClientEffects stickyBar={false} />
    </>
  );
}
