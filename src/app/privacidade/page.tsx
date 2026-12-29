import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description:
    "Saiba como a Propoz coleta, protege e trata seus dados e as mensagens de clientes inseridas na plataforma.",
};

export default async function PrivacyPage() {
  const session = await auth();

  return (
    <>
      <SiteHeader loggedIn={!!session?.user} />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-sm font-medium text-brand">Privacidade & LGPD</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Política de Privacidade</h1>
        <p className="mt-2 text-xs text-muted-foreground">
          Última atualização: dezembro de 2026 · Domínio oficial: usepropoz.com.br
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">1. Quais dados coletamos</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-foreground">Dados de conta:</strong> nome, e-mail, senha
                armazenada com hash (ou foto e identificador quando você entra com Google).
              </li>
              <li>
                <strong className="text-foreground">Dados da sua marca e serviços:</strong> nome da
                empresa, logo, cor, contatos e tabela de preços cadastrada opcionalmente por você.
              </li>
              <li>
                <strong className="text-foreground">Propostas e mensagens inseridas:</strong> o
                texto ou áudio enviado para gerar propostas, o conteúdo gerado, contatos do CRM e
                registros de visualização/aprovação das propostas públicas.
              </li>
              <li>
                <strong className="text-foreground">Dados de pagamento:</strong> processados
                diretamente pelo Stripe. A Propoz não armazena número completo de cartão de crédito.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">
              2. Como as mensagens dos seus clientes são tratadas
            </h2>
            <p>
              As mensagens e áudios inseridos na criação de proposta são armazenados na sua conta
              (banco de dados MongoDB) e enviados ao provedor de inteligência artificial configurado
              pela plataforma (via OpenRouter e/ou provedor de transcrição quando aplicável){" "}
              <strong className="text-foreground">
                estritamente para gerar, transcrever, refinar ou simplificar a sua proposta
              </strong>
              .
            </p>
            <p>
              <strong className="text-foreground">Nunca</strong> vendemos dados de clientes e{" "}
              <strong className="text-foreground">nunca</strong> transmitimos conteúdo de propostas,
              mensagens de WhatsApp, áudios ou CPF/CNPJ de signatários para plataformas de
              publicidade como o Meta Ads.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">
              3. Cookies e mensuração de campanhas
            </h2>
            <p>
              Utilizamos cookies essenciais para manter sua sessão autenticada e garantir a
              segurança do login. Quando habilitado e somente após o seu consentimento explícito no
              aviso de cookies, podemos utilizar o Meta Pixel e a API de Conversões para mensurar
              eventos agregados de funil (como visita à página, criação de conta, primeira proposta,
              compartilhamento, início de checkout e assinatura confirmada), sempre sem conteúdo das
              suas propostas.
            </p>
            <p>
              Você pode optar por <strong className="text-foreground">Apenas essenciais</strong> a
              qualquer momento sem prejuízo ao uso da plataforma.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">
              4. Notificações de abertura e assinatura
            </h2>
            <p>
              Quando um cliente abre o link público de uma proposta (e não é o próprio autor
              logado), registramos data/hora e contagem de visualizações para exibição no seu
              painel. Ao aprovar formalmente, registramos os dados preenchidos pelo aprovador
              (nome, CPF/CNPJ, assinatura desenhada, data/hora e endereço IP).
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-foreground">5. Seus direitos (LGPD)</h2>
            <p>
              Você pode solicitar acesso, correção ou exclusão dos seus dados pessoais e das suas
              propostas a qualquer momento pelo nosso{" "}
              <Link href="/suporte" className="font-medium text-brand hover:underline">
                canal oficial de suporte
              </Link>
              . Você também pode excluir propostas diretamente no painel.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
