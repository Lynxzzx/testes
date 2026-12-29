import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CreditCard, LifeBuoy, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { SiteFooter } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { PUBLIC_SUPPORT } from "@/lib/testimonials";

export const metadata: Metadata = {
  title: "Suporte",
  description:
    "Canal oficial de suporte da Propoz, dúvidas sobre assinatura, cancelamento e privacidade.",
};

export default async function SupportPage() {
  const session = await auth();
  const cleanWhats = PUBLIC_SUPPORT.whatsapp.replace(/\D/g, "");
  const whatsHref = cleanWhats
    ? `https://wa.me/${cleanWhats}?text=${encodeURIComponent(
        "Olá! Preciso de suporte na Propoz."
      )}`
    : null;

  return (
    <>
      <SiteHeader loggedIn={!!session?.user} />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-sm font-medium text-brand">Central de ajuda</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Suporte oficial da Propoz
        </h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Precisa de ajuda com sua conta, propostas, pagamento ou cancelamento? Confira os caminhos
          rápidos abaixo ou entre em contato diretamente.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border bg-background p-6 shadow-xs">
            <CreditCard className="size-5 text-brand" />
            <h2 className="mt-3 font-semibold">Gerenciar ou cancelar assinatura</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Assinaturas no cartão podem ser canceladas ou alteradas a qualquer momento, sem
              fidelidade: acesse <strong>Plano</strong> dentro do painel e clique em{" "}
              <strong>Gerenciar assinatura no Stripe</strong>. Pagamentos via Pix não renovam
              automaticamente.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <Link href="/dashboard/plano">
                Ir para Plano e cobrança <ArrowRight />
              </Link>
            </Button>
          </div>

          <div className="rounded-2xl border bg-background p-6 shadow-xs">
            <LifeBuoy className="size-5 text-brand" />
            <h2 className="mt-3 font-semibold">Falar com o suporte</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {whatsHref || PUBLIC_SUPPORT.email
                ? "Escolha o canal abaixo para atendimento sobre sua conta ou cobrança."
                : "Se você já possui conta, utilize o botão Suporte no canto inferior direito do painel após entrar."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {whatsHref && (
                <Button asChild size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700">
                  <a href={whatsHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" /> WhatsApp do suporte
                  </a>
                </Button>
              )}
              {PUBLIC_SUPPORT.email && (
                <Button asChild variant="outline" size="sm">
                  <a href={`mailto:${PUBLIC_SUPPORT.email}`}>
                    <Mail className="size-4" /> {PUBLIC_SUPPORT.email}
                  </a>
                </Button>
              )}
              {!whatsHref && !PUBLIC_SUPPORT.email && (
                <Button asChild variant="brand" size="sm">
                  <Link href="/login">
                    Entrar no painel <ArrowRight />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        <section className="mt-10 rounded-2xl border bg-muted/30 p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" />
            <div className="text-sm text-muted-foreground">
              <p className="font-semibold text-foreground">Documentos e transparência</p>
              <p className="mt-1">
                Consulte nossos{" "}
                <Link href="/termos" className="text-brand hover:underline">
                  Termos de Uso
                </Link>{" "}
                e a{" "}
                <Link href="/privacidade" className="text-brand hover:underline">
                  Política de Privacidade
                </Link>{" "}
                para entender como seus dados são tratados e protegidos.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
