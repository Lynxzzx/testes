import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, FileText, MessageCircle, ShieldCheck } from "lucide-react";
import { SiteFooter } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Sobre a Propoz",
  description:
    "Conheça a Propoz: a ferramenta que ajuda freelancers, agências e prestadores de serviços a transformar mensagens do WhatsApp em propostas profissionais.",
};

export default async function AboutPage() {
  const session = await auth();

  return (
    <>
      <SiteHeader loggedIn={!!session?.user} />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-sm font-medium text-brand">Sobre a Propoz</p>
        <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Propostas comerciais claras, organizadas e prontas para o celular.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-muted-foreground">
          A Propoz (usepropoz.com.br) foi criada para resolver uma dor comum de quem vende serviços
          no Brasil: transformar conversas e áudios do WhatsApp em uma proposta bem estruturada,
          sem passar horas ajustando documentos antigos no Word ou Canva.
        </p>

        <section className="mt-10 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: MessageCircle,
              title: "Pensada para o fluxo do WhatsApp",
              text: "Cole a mensagem do cliente, suba um áudio ou grave um resumo falando para estruturar o rascunho da proposta.",
            },
            {
              icon: FileText,
              title: "Seus preços, suas regras",
              text: "Cadastre seus serviços e valores padrão, edite qualquer item diretamente e apresente até 3 opções de pacote.",
            },
            {
              icon: Eye,
              title: "Visibilidade real da negociação",
              text: "Envie um link com sua marca e acompanhe quando a proposta foi enviada, visualizada e aprovada pelo cliente.",
            },
            {
              icon: ShieldCheck,
              title: "Transparência de dados e cobrança",
              text: "Sem letras miúdas: plano gratuito real com 3 propostas/mês e plano Pro por R$ 39/mês via Stripe, sem fidelidade.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border bg-background p-5 shadow-xs">
              <item.icon className="size-5 text-brand" />
              <h2 className="mt-3 font-semibold">{item.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 rounded-2xl border bg-muted/30 p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Transparência comercial</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>
                <strong className="text-foreground">Plano Free:</strong> R$ 0/mês com até 3
                propostas mensais, renovadas todo dia 1º, sem cartão de crédito.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>
                <strong className="text-foreground">Plano Pro:</strong> R$ 39/mês (cartão com
                renovação mensal ou Pix avulso de 30 dias), propostas ilimitadas e sem marca d&apos;água.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span>
                <strong className="text-foreground">Documentação e suporte:</strong> consulte nossos{" "}
                <Link href="/termos" className="text-brand hover:underline">
                  Termos de Uso
                </Link>
                ,{" "}
                <Link href="/privacidade" className="text-brand hover:underline">
                  Política de Privacidade
                </Link>{" "}
                e o{" "}
                <Link href="/suporte" className="text-brand hover:underline">
                  canal oficial de suporte
                </Link>
                .
              </span>
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="brand">
              <Link href="/cadastro">
                Criar minha proposta grátis <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/demo">Ver uma proposta funcionando</Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
