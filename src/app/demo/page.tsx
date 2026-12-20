import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { PublicProposalView } from "@/components/proposal/public-proposal-view";
import { DEMO_PROPOSAL } from "@/lib/demo-proposal";

export const metadata: Metadata = {
  title: "Proposta Exemplo · Teste como se fosse seu cliente",
  description:
    "Veja na prática o acabamento de uma proposta criada no Propoz, role pelo celular, ouça o recado do topo e teste o botão Aprovar.",
};

export default function DemoProposalPage() {
  return (
    <div className="min-h-dvh">
      <div className="sticky top-0 z-50 border-b border-white/10 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs sm:px-6">
          <span className="inline-flex items-center gap-2 font-medium text-slate-100">
            <Eye className="size-3.5 shrink-0 text-emerald-400" />
            <span>
              <strong>Modo demonstração</strong> · Você está vendo como se fosse seu cliente. Role
              até o fim e teste o botão <strong>Aprovar</strong>!
            </span>
          </span>
          <Link
            href="/cadastro"
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            Criar minha proposta grátis <ArrowRight className="size-3" />
          </Link>
        </div>
      </div>

      <PublicProposalView proposal={DEMO_PROPOSAL} demoMode />
    </div>
  );
}
