import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Eye, MessageCircle, Star, X } from "lucide-react";
import { SiteFooter } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header";
import { Button } from "@/components/ui/button";
import { AUDIENCE_PAGES, getAudiencePage } from "@/lib/audience-pages";
import { auth } from "@/lib/auth";
import { getCanonicalSiteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return AUDIENCE_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getAudiencePage(slug);
  if (!page) return { title: "Propoz" };
  const canonical = `${getCanonicalSiteUrl()}/para/${page.slug}`;
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: canonical,
      locale: "pt_BR",
      type: "website",
    },
  };
}

export default async function AudienceLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getAudiencePage(slug);
  if (!page) notFound();

  const session = await auth();
  const canonical = `${getCanonicalSiteUrl()}/para/${page.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `Propoz para ${page.label}`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: canonical,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BRL",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.a,
          },
        })),
      },
    ],
  };

  return (
    <>
      <SiteHeader loggedIn={!!session?.user} />
      <main>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <section className="relative overflow-hidden border-b py-14 sm:py-20">
          <div className="bg-grid pointer-events-none absolute inset-0 -z-10" />
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <p className="text-sm font-medium text-brand">{page.eyebrow}</p>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
              {page.headline}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
              {page.subheadline}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" variant="brand" className="h-12 w-full sm:w-auto">
                <Link href="/cadastro">
                  Criar minha proposta grátis <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 w-full sm:w-auto">
                <Link href="/demo">
                  <Eye className="size-4" /> Ver uma proposta funcionando
                </Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              3 propostas grátis por mês. Sem cartão.
            </p>
          </div>
        </section>

        {/* Dores específicas + exemplo do nicho */}
        <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border bg-muted/25 p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Situações comuns de {page.label}
              </p>
              <h2 className="mt-1 text-xl font-semibold">O que costuma travar a venda</h2>
              <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
                {page.pains.map((pain) => (
                  <li key={pain} className="flex items-start gap-2.5">
                    <X className="mt-0.5 size-4 shrink-0 text-rose-500" />
                    <span>{pain}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border bg-background p-6 shadow-xs">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <MessageCircle className="size-3.5" /> Exemplo de mensagem no WhatsApp
              </p>
              <p className="mt-2 rounded-xl border bg-emerald-50/60 p-4 text-sm leading-relaxed text-slate-800">
                &ldquo;{page.sampleWhatsapp}&rdquo;
              </p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand">
                Estrutura sugerida: {page.sampleProposalTitle}
              </p>
              <ul className="mt-2.5 space-y-2 text-sm">
                {page.recommendedSections.map((sec) => (
                  <li key={sec} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    <span>{sec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {page.examplePackages.map((pkg) => (
              <div
                key={pkg.name}
                className={cn(
                  "rounded-2xl border p-5",
                  pkg.highlight ? "border-brand bg-brand/5 shadow-sm" : "bg-background"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{pkg.name}</span>
                  {pkg.highlight && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-white">
                      <Star className="size-2.5 fill-current" /> Recomendada
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{pkg.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ do nicho */}
        <section className="border-t bg-muted/30 py-14 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
              Perguntas frequentes
            </h2>
            <div className="mt-8 divide-y rounded-2xl border bg-background">
              {page.faqs.map((f) => (
                <details key={f.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {f.q}
                    <span className="text-muted-foreground transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Outros nichos */}
        <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Veja também para outros profissionais
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {AUDIENCE_PAGES.filter((p) => p.slug !== page.slug).map((other) => (
              <Link
                key={other.slug}
                href={`/para/${other.slug}`}
                className="inline-flex min-h-10 items-center rounded-full border bg-background px-4 py-1.5 text-xs font-medium transition-colors hover:border-brand/40 hover:text-brand"
              >
                {other.label}
              </Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
