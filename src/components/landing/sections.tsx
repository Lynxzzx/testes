import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Download,
  Eye,
  FileSignature,
  Gauge,
  Layers,
  Mic,
  PenLine,
  Send,
  ShieldCheck,
  Wand2,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { PricingCards } from "@/components/pricing-cards";
import { Button } from "@/components/ui/button";
import { VERIFIED_TESTIMONIALS, PUBLIC_SUPPORT } from "@/lib/testimonials";

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-medium text-brand">{eyebrow}</p>
      <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {description && <p className="mt-4 text-pretty text-muted-foreground">{description}</p>}
    </div>
  );
}

export function SocialProof() {
  const items = [
    "Freelancers",
    "Designers",
    "Agências digitais",
    "Social media",
    "Gestores de tráfego",
    "Consultores",
  ];
  return (
    <section className="border-y bg-muted/30">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-7 sm:flex-row sm:justify-between sm:px-6">
        <p className="text-sm text-muted-foreground">Feita para quem vende serviços pelo WhatsApp:</p>
        <div className="flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm font-medium text-foreground/75">
          {items.map((i) => (
            <span key={i}>{i}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    {
      icon: ClipboardPaste,
      title: "1. Cole a mensagem ou áudio",
      text: "Traga o texto que o cliente enviou no WhatsApp, suba o áudio encaminhado ou grave um resumo falando.",
    },
    {
      icon: Wand2,
      title: "2. Revise valores e escopo",
      text: "A IA usa seus preços fixos salvos, alerta sobre pedidos vagos e deixa editar qualquer valor ou texto direto na tela.",
    },
    {
      icon: Send,
      title: "3. Envie o link e acompanhe",
      text: "Compartilhe um link limpo com a sua marca. Saiba quando o cliente visualizou e receba a aprovação pelo celular.",
    },
  ];

  const manualPains = [
    "Procurar uma proposta antiga e sair trocando nome, data e valor na pressa",
    "Perder tempo formatando PDFs no Word, Google Docs ou Canva",
    "Esquecer de acompanhar orçamentos parados no meio do WhatsApp",
    "Ficar no escuro sem saber se o cliente sequer abriu o arquivo",
    "Reescrever escopo e pacotes do zero toda semana",
  ];

  const propozFlow = [
    "Cada proposta nasce estruturada a partir da conversa real do cliente",
    "Link interativo limpo para celular + PDF pronto quando precisar",
    "Propostas organizadas no painel com status claro de cada negociação",
    "Registro automático quando o cliente abre o link ou aprova",
    "Seus serviços, valores fixos e até 3 opções de pacote salvos para reutilizar",
  ];

  return (
    <section id="como-funciona" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Como funciona"
          title="Chega de improvisar proposta a cada orçamento"
          description="Menos tempo formatando documento. Mais organização e profissionalismo do pedido à aprovação."
        />

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-2xl border bg-background p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex size-10 items-center justify-center rounded-lg border bg-muted/50">
                  <s.icon className="size-5 text-brand" />
                </span>
                <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-5 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>

        {/* Comparativo honesto de rotina */}
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border bg-muted/25 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Processo manual tradicional
            </p>
            <h3 className="mt-1 text-lg font-semibold">Onde o tempo vai embora</h3>
            <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
              {manualPains.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <X className="mt-0.5 size-4 shrink-0 text-rose-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-brand/30 bg-background p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              Com a Propoz
            </p>
            <h3 className="mt-1 text-lg font-semibold">Fluxo organizado do início ao aceite</h3>
            <ul className="mt-5 space-y-3 text-sm">
              {propozFlow.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ViewTrackingSpotlight() {
  const states = [
    {
      icon: Send,
      badge: "Enviada",
      badgeClass: "border-brand/25 bg-brand/10 text-brand",
      title: "Proposta enviada",
      desc: "Quando você copia o link ou manda no WhatsApp, o status atualiza automaticamente no painel.",
      meta: "Link pronto · aguardando abertura",
    },
    {
      icon: Eye,
      badge: "Visualizada · 1x",
      badgeClass: "border-sky-500/25 bg-sky-500/10 text-sky-700",
      title: "Proposta visualizada",
      desc: "Assim que o cliente abre o link (fora você logado), o sistema registra data, hora e quantidade de aberturas.",
      meta: "Notificação registrada na linha do tempo",
      highlight: true,
    },
    {
      icon: CheckCircle2,
      badge: "Aprovada",
      badgeClass: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700",
      title: "Proposta aprovada",
      desc: "Quando o cliente aprova e assina pelo celular, o status vira Aprovada e o certificado aparece no PDF.",
      meta: "Nome, CPF/CNPJ, assinatura, data e IP",
    },
  ];

  return (
    <section className="border-y bg-muted/30 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Acompanhamento em tempo real"
          title="Chega de ficar se perguntando se o cliente viu sua proposta."
          description="Acompanhe os estados reais de cada negociação dentro do seu painel — do envio do link até o aceite pelo celular."
        />

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {states.map((st) => (
            <div
              key={st.title}
              className={`rounded-2xl border bg-background p-6 ${
                st.highlight ? "border-sky-500/40 shadow-md" : "shadow-xs"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex size-10 items-center justify-center rounded-lg border bg-muted/40">
                  <st.icon className="size-5 text-foreground" />
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${st.badgeClass}`}
                >
                  {st.badge}
                </span>
              </div>
              <h3 className="mt-5 font-semibold">{st.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{st.desc}</p>
              <p className="mt-4 flex items-center gap-1.5 border-t pt-3 text-xs text-muted-foreground">
                <Clock className="size-3.5" /> {st.meta}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Simulação ilustrativa dos estados reais registrados automaticamente no painel Propoz.
        </p>
      </div>
    </section>
  );
}

const examples = [
  {
    tag: "Identidade Visual",
    title: "Branding e cardápio digital para cafeteria",
    tone: "Consultivo",
    sections: ["Resumo", "Escopo protegido", "3 pacotes", "Cronograma"],
    excerpt:
      "Estrutura clara separando o que está incluso em cada pacote, com limite de revisões definido antes de você começar.",
  },
  {
    tag: "Social Media",
    title: "Gestão mensal de Instagram para clínica",
    tone: "Direto",
    sections: ["Diagnóstico", "Entregas mensais", "Investimento", "Próximos passos"],
    excerpt:
      "Apresenta quantidade exata de posts e reels, o que o cliente precisa enviar e as condições comerciais organizadas.",
  },
  {
    tag: "Site & Tráfego",
    title: "Novo site focado em WhatsApp + campanhas",
    tone: "Formal",
    sections: ["Desafio", "Escopo", "Cronograma", "Condições"],
    excerpt:
      "Traduz termos técnicos em benefícios fáceis para o cliente leigo entender e aprovar com segurança pelo celular.",
  },
];

export function Examples() {
  return (
    <section id="exemplos" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Exemplos ilustrativos"
          title="Propostas organizadas para você vender com mais clareza"
          description="Veja os formatos que a Propoz estrutura automaticamente e abra uma demonstração completa antes mesmo de criar conta."
        />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {examples.map((e) => (
            <article
              key={e.title}
              className="flex flex-col rounded-2xl border bg-background p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-md bg-brand/10 px-2 py-0.5 font-medium text-brand">
                  {e.tag}
                </span>
                <span className="text-muted-foreground">Tom: {e.tone}</span>
              </div>
              <div className="mt-5 h-1 w-8 rounded-full bg-brand" />
              <h3 className="mt-3 font-semibold leading-snug">{e.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                {e.excerpt}
              </p>
              <div className="mt-5 flex flex-wrap gap-1.5 border-t pt-4">
                {e.sections.map((s) => (
                  <span
                    key={s}
                    className="rounded border px-2 py-0.5 text-[11px] text-muted-foreground"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Button asChild variant="outline" size="lg" className="min-h-11">
            <Link href="/demo">
              <Eye className="size-4" /> Ver uma proposta funcionando na íntegra
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/**
 * Só renderiza cards quando houver depoimentos reais e autorizados em src/lib/testimonials.ts.
 */
export function RealSocialProof() {
  if (VERIFIED_TESTIMONIALS.length === 0) return null;

  return (
    <section className="border-t bg-muted/30 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Quem usa a Propoz"
          title="Relatos reais de profissionais e estúdios"
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {VERIFIED_TESTIMONIALS.map((t) => (
            <figure key={t.id} className="rounded-2xl border bg-background p-6 shadow-xs">
              <blockquote className="text-sm leading-relaxed text-foreground">
                &ldquo;{t.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t pt-4">
                {t.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={t.avatarUrl}
                    alt={t.name}
                    className="size-10 rounded-full border object-cover"
                  />
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand/10 text-sm font-semibold text-brand">
                    {t.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 text-xs">
                  <p className="truncate font-semibold text-foreground">{t.name}</p>
                  <p className="truncate text-muted-foreground">
                    {t.role}
                    {t.company ? ` · ${t.company}` : ""}
                  </p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Features() {
  const features = [
    {
      icon: Mic,
      title: "Áudio do WhatsApp → proposta",
      text: "Suba o áudio encaminhado do cliente ou grave um resumo falando para estruturar o briefing.",
    },
    {
      icon: PenLine,
      title: "Edição direta na tela",
      text: "Clique em preços, prazos ou textos para ajustar rapidamente, com salvamento automático.",
    },
    {
      icon: ShieldCheck,
      title: "Alertas de escopo e pedido vago",
      text: "Receba avisos privados sobre lacunas no briefing e 3 perguntas prontas antes de passar preço.",
    },
    {
      icon: Layers,
      title: "Até 3 opções de pacote",
      text: "Apresente opções comparáveis (Básica, Recomendada e Completa) para o cliente escolher com clareza.",
    },
    {
      icon: Gauge,
      title: "Seus serviços e preços salvos",
      text: "Cadastre quanto cobra por cada entrega e peça à IA para usar seus próprios valores.",
    },
    {
      icon: Download,
      title: "Link com sua marca + PDF",
      text: "Envie um endereço profissional (usepropoz.com.br/sua-marca/proposta) com recado curto e aceite digital.",
    },
  ];
  return (
    <section className="border-t bg-muted/20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Recursos incluídos"
          title="Uma forma mais profissional de conduzir cada negociação"
        />
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="bg-background p-6">
              <f.icon className="size-5 text-brand" />
              <h3 className="mt-4 font-medium">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="precos" className="scroll-mt-20 border-t bg-muted/30 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Planos e preços"
          title="Comece grátis e faça upgrade quando precisar de volume"
          description="Se você envia propostas com frequência, R$ 39/mês custa menos do que algumas horas gastas ajustando documentos manualmente."
        />
        <div className="mt-12">
          <PricingCards />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Sem fidelidade no plano mensal no cartão. Pagamentos via Pix liberam 30 dias sem renovação
          automática.
        </p>
      </div>
    </section>
  );
}

export function Faq() {
  const faqs = [
    {
      q: "Como funciona o plano gratuito?",
      a: "Você pode gerar até 3 propostas por mês sem precisar de cartão de crédito. O limite renova automaticamente todo dia 1º e os PDFs/links do plano Free exibem uma marca d'água discreta da Propoz.",
    },
    {
      q: "A IA inventa preços ou prazos?",
      a: "Ela prioriza os valores que você cadastrou em Meus Serviços e o que aparece na mensagem do cliente. Você pode revisar e editar qualquer valor, prazo ou texto antes de enviar.",
    },
    {
      q: "As mensagens dos meus clientes ficam seguras?",
      a: "Sim. As mensagens são armazenadas na sua conta e processadas pela IA apenas para criar, transcrever ou refinar sua proposta. Nunca vendemos esses dados nem enviamos o conteúdo das propostas para plataformas de anúncios.",
    },
    {
      q: "Quais formas de pagamento estão disponíveis no Pro?",
      a: "Pix (pagamento avulso que libera 30 dias sem renovação automática) e cartão de crédito (assinatura mensal de R$ 39/mês), processados via Stripe em reais (R$).",
    },
    {
      q: "Posso cancelar quando quiser?",
      a: "Sim. Na assinatura mensal no cartão, basta acessar Plano no painel e clicar em Gerenciar assinatura no Stripe para cancelar em poucos cliques, sem multa ou fidelidade. Suas propostas criadas continuam salvas.",
    },
  ];
  return (
    <section id="faq" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionHeading eyebrow="Dúvidas frequentes" title="Tudo claro antes de começar" />
        <div className="mt-10 divide-y rounded-2xl border bg-background">
          {faqs.map((f) => (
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
  );
}

export function FinalCta() {
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-24">
      <div className="mx-auto max-w-5xl rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-14">
        <FileSignature className="mx-auto size-9 text-white/85" />
        <h2 className="mt-5 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Teste agora com uma mensagem real do seu WhatsApp.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/75 sm:text-base">
          3 propostas grátis por mês, cadastro rápido com Google e sem cartão de crédito.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="h-12 w-full bg-white text-primary hover:bg-white/90 sm:w-auto"
          >
            <Link href="/cadastro">
              Criar minha proposta grátis <ArrowRight />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 w-full border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white sm:w-auto"
          >
            <Link href="/demo">Ver uma proposta funcionando</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  const cleanWhats = PUBLIC_SUPPORT.whatsapp.replace(/\D/g, "");
  const whatsHref = cleanWhats
    ? `https://wa.me/${cleanWhats}?text=${encodeURIComponent("Olá! Tenho uma dúvida sobre a Propoz.")}`
    : null;

  return (
    <footer className="border-t bg-background pb-20 sm:pb-0">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm text-muted-foreground sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-xs leading-relaxed">
            Propostas comerciais profissionais a partir de mensagens do WhatsApp, com link
            interativo, aviso de visualização e aprovação pelo celular.
          </p>
          <p className="text-xs">© {new Date().getFullYear()} Propoz · usepropoz.com.br</p>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-foreground">Produto</p>
          <ul className="space-y-2">
            <li>
              <Link href="/demo" className="hover:text-foreground">
                Ver proposta funcionando
              </Link>
            </li>
            <li>
              <Link href="/#experimente" className="hover:text-foreground">
                Experimente a Propoz
              </Link>
            </li>
            <li>
              <Link href="/#precos" className="hover:text-foreground">
                Planos e preços
              </Link>
            </li>
            <li>
              <Link href="/originals" className="hover:text-foreground">
                Propoz Originals
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-foreground">Para quem é</p>
          <ul className="space-y-2">
            <li>
              <Link href="/para/freelancers" className="hover:text-foreground">
                Freelancers
              </Link>
            </li>
            <li>
              <Link href="/para/designers" className="hover:text-foreground">
                Designers
              </Link>
            </li>
            <li>
              <Link href="/para/social-media" className="hover:text-foreground">
                Social Media
              </Link>
            </li>
            <li>
              <Link href="/para/agencias-digitais" className="hover:text-foreground">
                Agências digitais
              </Link>
            </li>
            <li>
              <Link href="/para/desenvolvedores-web" className="hover:text-foreground">
                Desenvolvedores web
              </Link>
            </li>
            <li>
              <Link href="/para/gestores-de-trafego" className="hover:text-foreground">
                Gestores de tráfego
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-foreground">Suporte & Transparência</p>
          <ul className="space-y-2">
            <li>
              <Link href="/sobre" className="hover:text-foreground">
                Sobre a Propoz
              </Link>
            </li>
            <li>
              <Link href="/suporte" className="hover:text-foreground">
                Central de suporte
              </Link>
            </li>
            {whatsHref && (
              <li>
                <a
                  href={whatsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline"
                >
                  WhatsApp oficial
                </a>
              </li>
            )}
            {PUBLIC_SUPPORT.email && (
              <li>
                <a href={`mailto:${PUBLIC_SUPPORT.email}`} className="hover:text-foreground">
                  {PUBLIC_SUPPORT.email}
                </a>
              </li>
            )}
            <li>
              <Link href="/termos" className="hover:text-foreground">
                Termos de Uso
              </Link>
            </li>
            <li>
              <Link href="/privacidade" className="hover:text-foreground">
                Política de Privacidade
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
