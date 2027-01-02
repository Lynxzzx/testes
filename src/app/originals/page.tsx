import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clapperboard, ExternalLink, Eye, Play } from "lucide-react";
import { SiteFooter } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { ORIGINAL_EPISODES, SOCIAL_CHANNELS } from "@/lib/originals";
import { getCanonicalSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Propoz Originals · Série animada",
  description:
    "Conheça a série animada da Propoz sobre bastidores de freelancers, orçamentos no WhatsApp e fechamento de contratos.",
  alternates: { canonical: `${getCanonicalSiteUrl()}/originals` },
};

export default async function OriginalsPage() {
  const session = await auth();

  return (
    <>
      <SiteHeader loggedIn={!!session?.user} />
      <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-brand">
            <Clapperboard className="size-3.5" /> Propoz Originals
          </p>
          <h1 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
            Histórias reais de quem vende serviços pelo WhatsApp
          </h1>
          <p className="mt-4 text-pretty text-muted-foreground">
            Nossa série animada curta publicada no TikTok e Instagram — leve, direta e conectada ao
            dia a dia de freelancers e agências.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {SOCIAL_CHANNELS.tiktok && (
              <Button asChild variant="outline" size="sm" className="min-h-10">
                <a href={SOCIAL_CHANNELS.tiktok} target="_blank" rel="noopener noreferrer">
                  Acompanhar no TikTok <ExternalLink className="size-3.5" />
                </a>
              </Button>
            )}
            {SOCIAL_CHANNELS.instagram && (
              <Button asChild variant="outline" size="sm" className="min-h-10">
                <a href={SOCIAL_CHANNELS.instagram} target="_blank" rel="noopener noreferrer">
                  Acompanhar no Instagram <ExternalLink className="size-3.5" />
                </a>
              </Button>
            )}
          </div>
        </div>

        {ORIGINAL_EPISODES.length > 0 ? (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ORIGINAL_EPISODES.map((ep) => (
              <article
                key={ep.id}
                className="flex flex-col rounded-2xl border bg-background p-5 shadow-xs"
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono font-semibold text-brand">EP {ep.number}</span>
                  <span>{ep.duration}</span>
                </div>
                <h2 className="mt-3 font-semibold leading-snug">{ep.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {ep.summary}
                </p>
                <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                  {ep.tiktokUrl && (
                    <Button asChild variant="outline" size="sm" className="min-h-9 flex-1 text-xs">
                      <a href={ep.tiktokUrl} target="_blank" rel="noopener noreferrer">
                        <Play className="size-3" /> TikTok
                      </a>
                    </Button>
                  )}
                  {ep.instagramUrl && (
                    <Button asChild variant="outline" size="sm" className="min-h-9 flex-1 text-xs">
                      <a href={ep.instagramUrl} target="_blank" rel="noopener noreferrer">
                        <Play className="size-3" /> Instagram
                      </a>
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-2xl border border-dashed bg-muted/20 px-6 py-14 text-center">
            <Play className="mx-auto size-8 text-brand" />
            <h2 className="mt-4 text-lg font-semibold">Novos episódios chegam aqui em breve</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Esta página reúne os episódios oficiais da série sem embeds pesados, mantendo o site
              rápido no celular. Enquanto isso, experimente a Propoz na prática.
            </p>
          </div>
        )}

        <div className="mt-12 flex flex-col items-center justify-center gap-3 rounded-2xl border bg-background p-6 text-center shadow-xs sm:flex-row sm:justify-between sm:text-left sm:p-8">
          <div>
            <h2 className="text-lg font-semibold">Veio pelos vídeos?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Teste uma proposta pronta ou gere a sua grátis em poucos minutos.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/demo">
                <Eye className="size-4" /> Ver demo
              </Link>
            </Button>
            <Button asChild variant="brand" className="min-h-11">
              <Link href="/cadastro">
                Criar minha proposta grátis <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
