import Link from "next/link";
import { CheckCircle2, Eye, FileSignature, MessageCircle } from "lucide-react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-4 py-8 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          Ao continuar, você concorda com os{" "}
          <Link href="/termos" className="underline hover:text-foreground">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link href="/privacidade" className="underline hover:text-foreground">
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
      <div className="relative hidden overflow-hidden border-l bg-muted/40 lg:block">
        <div className="bg-grid absolute inset-0" />
        <div className="relative flex h-full flex-col justify-center p-16">
          <div className="max-w-md space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                Como funciona na prática
              </p>
              <h2 className="mt-2 text-2xl font-semibold leading-snug tracking-tight">
                Da mensagem no WhatsApp até a proposta aprovada no celular.
              </h2>
            </div>

            <div className="space-y-4 rounded-2xl border bg-background/90 p-5 shadow-xs backdrop-blur">
              {[
                {
                  icon: MessageCircle,
                  title: "Cole a mensagem ou suba o áudio",
                  desc: "Use uma mensagem real ou teste com os exemplos prontos.",
                },
                {
                  icon: Eye,
                  title: "Saiba quando o cliente abriu",
                  desc: "Envie um link com a sua marca e acompanhe visualizações no painel.",
                },
                {
                  icon: FileSignature,
                  title: "Receba o aceite pelo celular",
                  desc: "O cliente revisa pacotes e aprova direto na tela, com PDF pronto.",
                },
              ].map((step) => (
                <div key={step.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                    <step.icon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{step.title}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="size-3.5 text-emerald-600" /> 3 propostas grátis/mês
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="size-3.5 text-emerald-600" /> Sem cartão de crédito
              </span>
            </div>

            <div className="flex items-center gap-5 pt-2 text-sm">
              <Link href="/demo" className="font-medium text-brand hover:underline">
                Ver proposta de exemplo →
              </Link>
              <Link href="/" className="text-muted-foreground hover:text-foreground">
                Voltar para o site
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
