import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description:
    "Termos de uso, condições da assinatura, cancelamento e responsabilidades da plataforma Propoz.",
};

export default async function TermsPage() {
  const session = await auth();

  return (
    <>
      <SiteHeader loggedIn={!!session?.user} />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-sm font-medium text-brand">Documento legal</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Termos de Uso</h1>
        <p className="mt-2 text-xs text-muted-foreground">
          Última atualização: dezembro de 2026 · Domínio oficial: usepropoz.com.br
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">1. Sobre o serviço</h2>
            <p>
              A Propoz é uma plataforma online (SaaS) que auxilia freelancers, agências e prestadores
              de serviços a redigir, editar, compartilhar e exportar propostas comerciais em PDF e
              link interativo, com apoio de inteligência artificial.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">2. Cadastro e responsabilidade da conta</h2>
            <p>
              Para usar a plataforma, você pode criar uma conta com Google ou com e-mail e senha.
              Você é responsável por manter suas credenciais seguras e por revisar integralmente os
              textos, valores, prazos e condições comerciais antes de enviar qualquer proposta ao
              seu cliente final.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">3. Planos, cobrança e cancelamento</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-foreground">Plano Free (R$ 0/mês):</strong> permite gerar
                até 3 propostas por mês, renovadas todo dia 1º. Inclui marca d&apos;água discreta nos
                PDFs/links e histórico dos últimos 30 dias.
              </li>
              <li>
                <strong className="text-foreground">Plano Pro — Cartão (R$ 39/mês):</strong>{" "}
                assinatura mensal recorrente processada via Stripe, sem fidelidade. A renovação
                ocorre automaticamente a cada ciclo mensal até que seja cancelada pelo próprio
                usuário em <em>Plano → Gerenciar assinatura no Stripe</em>.
              </li>
              <li>
                <strong className="text-foreground">Plano Pro — Pix (R$ 39):</strong> pagamento
                avulso que libera 30 dias de acesso ao Plano Pro, sem renovação automática.
              </li>
              <li>
                <strong className="text-foreground">Preservação de propostas:</strong> caso você
                permaneça ou retorne ao plano Free, suas propostas já criadas não são apagadas;
                apenas o limite mensal de novas gerações e a exibição de histórico passam a seguir
                as regras do plano Free.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">4. Conteúdo gerado e propriedade</h2>
            <p>
              As propostas criadas por você na plataforma pertencem a você e à sua empresa. A
              inteligência artificial gera um rascunho para acelerar o trabalho; valores, escopos,
              condições jurídicas e prazos devem sempre ser conferidos e validados pelo usuário
              antes do envio ou assinatura.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">5. Uso adequado e assinatura digital</h2>
            <p>
              Não é permitido utilizar a Propoz para envio de spam, conteúdo ilícito, fraudes ou
              tentativas de comprometer a segurança da plataforma. O registro de aceite digital
              salva nome, documento informado, imagem da assinatura, data/hora e IP do momento do
              clique como evidência comercial; para contratos complexos de alto risco jurídico,
              recomenda-se orientação jurídica específica.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">6. Contato e suporte</h2>
            <p>
              Dúvidas sobre estes Termos, cobranças ou cancelamento podem ser enviadas pelo nosso{" "}
              <Link href="/suporte" className="font-medium text-brand hover:underline">
                canal de suporte
              </Link>
              . Consulte também a{" "}
              <Link href="/privacidade" className="font-medium text-brand hover:underline">
                Política de Privacidade
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
