import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye } from "lucide-react";
import { InteractiveJourney } from "@/components/landing/interactive-journey";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-18">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
            Transforme mensagens do WhatsApp em propostas comerciais profissionais em segundos.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base text-muted-foreground sm:mt-6 sm:text-lg">
            Cole a mensagem do cliente, gere uma proposta personalizada, envie o link e saiba quando
            ele abriu ou aprovou.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              variant="brand"
              className="h-12 w-full px-7 text-base font-semibold sm:w-auto sm:text-sm"
            >
              <Link href="/cadastro">
                Criar minha proposta grátis <ArrowRight />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full text-base sm:w-auto sm:text-sm"
            >
              <Link href="/demo">
                <Eye className="size-4" /> Ver uma proposta funcionando
              </Link>
            </Button>
          </div>

          <p className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-600" /> 3 propostas grátis por mês
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-600" /> Sem cartão de crédito
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-emerald-600" /> Cadastro rápido com Google
            </span>
          </p>
        </div>

        <InteractiveJourney />
      </div>
    </section>
  );
}
