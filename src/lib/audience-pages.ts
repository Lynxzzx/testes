export type AudiencePageData = {
  slug: string;
  label: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  pains: string[];
  sampleWhatsapp: string;
  sampleProposalTitle: string;
  recommendedSections: string[];
  examplePackages: { name: string; highlight?: boolean; summary: string }[];
  faqs: { q: string; a: string }[];
};

export const AUDIENCE_PAGES: AudiencePageData[] = [
  {
    slug: "freelancers",
    label: "Freelancers",
    metaTitle: "Propostas comerciais para Freelancers | Propoz",
    metaDescription:
      "Transforme mensagens e áudios do WhatsApp em propostas claras com escopo protegido, aviso de visualização e aprovação pelo celular.",
    eyebrow: "Propoz para Freelancers",
    headline: "Pare de perder a tarde montando orçamento no Word para cada cliente.",
    subheadline:
      "Cole a conversa do WhatsApp, aplique seus preços salvos e mande um link profissional que o cliente abre e aprova direto no celular.",
    pains: [
      "Responder pedidos com 'me passa um preço' sem saber por onde começar",
      "Cliente pedindo alterações extras porque o escopo não estava claro",
      "Ficar esperando retorno sem saber se o cliente abriu o orçamento",
    ],
    sampleWhatsapp:
      "Oi! Preciso de uma força com meu projeto ainda este mês. Consegue me mandar um orçamento com o que entra e o prazo?",
    sampleProposalTitle: "Proposta Comercial — Projeto Sob Medida",
    recommendedSections: [
      "Resumo do objetivo em linguagem simples",
      "Escopo e o que não está incluso",
      "Limite claro de rodadas de revisão",
      "Opções de pacote e aprovação pelo celular",
    ],
    examplePackages: [
      { name: "Essencial", summary: "Entrega direta para resolver a prioridade." },
      { name: "Recomendada", highlight: true, summary: "Escopo completo com melhor equilíbrio." },
      { name: "Completa", summary: "Inclui suporte extra após a entrega." },
    ],
    faqs: [
      {
        q: "Funciona para qualquer área de serviço?",
        a: "Sim. Você cadastra seus próprios serviços e preços em Meus Serviços e a IA estrutura a proposta sob medida a partir da mensagem do cliente.",
      },
      {
        q: "Preciso pagar para testar?",
        a: "Não. O plano Free oferece 3 propostas por mês sem cartão de crédito.",
      },
      {
        q: "E se o cliente mandar um pedido muito vago?",
        a: "O detector de pedido vago sugere 3 perguntas curtas prontas para você enviar no WhatsApp antes de passar preço.",
      },
    ],
  },
  {
    slug: "designers",
    label: "Designers",
    metaTitle: "Propostas comerciais para Designers e Branding | Propoz",
    metaDescription:
      "Apresente propostas de identidade visual, embalagens e social design com limite de revisões travado, 3 pacotes e link com sua marca.",
    eyebrow: "Propoz para Designers",
    headline: "Apresente sua identidade visual com o mesmo cuidado do seu portfólio.",
    subheadline:
      "Troque PDFs sem graça por um link limpo com sua marca, pacotes comparáveis (Básica, Recomendada e Completa) e rodadas de revisão bem definidas.",
    pains: [
      "Cliente sem nome oficial da marca pedindo 'só um logo rapidinho'",
      "Rodadas infinitas de ajuste porque o limite não ficou travado por escrito",
      "Mandar apenas um preço seco no WhatsApp sem valorizar o processo criativo",
    ],
    sampleWhatsapp:
      "Oi! Tô abrindo uma marca de cosméticos e queria logotipo, cores e embalagem pro mês que vem. Quanto fica?",
    sampleProposalTitle: "Identidade Visual & Embalagens — Nova Marca",
    recommendedSections: [
      "Direção criativa e objetivo visual",
      "Entregáveis exatos (arquivos abertos e finais)",
      "Limite de 2 rodadas de revisão por etapa",
      "3 opções de pacote para o cliente escolher",
    ],
    examplePackages: [
      { name: "Básica", summary: "Logotipo principal, cores e tipografia." },
      { name: "Recomendada", highlight: true, summary: "Identidade completa + aplicações + manual." },
      { name: "Completa", summary: "Identidade + embalagens + materiais de lançamento." },
    ],
    faqs: [
      {
        q: "Posso colocar minha logo e cor na proposta?",
        a: "Sim. Em Conta e marca você envia sua logo, escolhe a cor primária e define o endereço personalizado usepropoz.com.br/sua-marca.",
      },
      {
        q: "A proposta protege contra revisões ilimitadas?",
        a: "Sim. Os alertas privados identificam pedidos abertos e permitem adicionar cláusulas de proteção com 1 clique.",
      },
      {
        q: "O cliente consegue escolher o pacote pelo celular?",
        a: "Sim. Ele toca no pacote desejado e o valor é validado diretamente no servidor ao aprovar.",
      },
    ],
  },
  {
    slug: "social-media",
    label: "Social Media",
    metaTitle: "Propostas comerciais para Social Media | Propoz",
    metaDescription:
      "Organize propostas mensais de gestão de Instagram, posts e reels separando entregas, gravações e aprovação pelo celular.",
    eyebrow: "Propoz para Social Media",
    headline: "Deixe claro o que entra no pacote mensal — e evite acumular função extra.",
    subheadline:
      "Estruture calendário, quantidade de posts, reels e limites (como responder direct ou tráfego pago) em uma proposta clara pronta para o WhatsApp.",
    pains: [
      "Cliente achando que gestão de Instagram inclui fotos, atendimento e anúncios",
      "Prazo urgente para campanha sem material gravado pronto",
      "Dificuldade para explicar o valor do acompanhamento mensal",
    ],
    sampleWhatsapp:
      "Oi! Preciso de alguém pro Insta da clínica: posts todo dia, reels e responder direct. Quanto você cobra por mês?",
    sampleProposalTitle: "Gestão Estratégica de Redes Sociais — Mensal",
    recommendedSections: [
      "Objetivo de presença e geração de contatos",
      "Quantidade exata de posts, reels e stories",
      "O que fica fora do pacote mensal",
      "Pacotes mensais comparáveis",
    ],
    examplePackages: [
      { name: "Básica", summary: "Calendário mensal e artes semanais." },
      { name: "Recomendada", highlight: true, summary: "Posts + reels curtos + acompanhamento mensal." },
      { name: "Completa", summary: "Volume ampliado + roteiros e reunião estratégica." },
    ],
    faqs: [
      {
        q: "Consigo cadastrar meus pacotes mensais fixos?",
        a: "Sim. Em Meus Serviços você define o tipo 'Por mês' e a IA prioriza seus valores reais.",
      },
      {
        q: "Posso gravar um recado curto para humanizar a proposta?",
        a: "Sim. Você pode gravar um mini-áudio ou bolinha de vídeo de até 30 segundos no topo do link.",
      },
      {
        q: "Consigo saber se o cliente já abriu o orçamento?",
        a: "Sim. O painel registra automaticamente quando o link é visualizado pelo cliente.",
      },
    ],
  },
  {
    slug: "agencias-digitais",
    label: "Agências Digitais",
    metaTitle: "Propostas comerciais e CRM para Agências Digitais | Propoz",
    metaDescription:
      "Padronize propostas da sua agência, acompanhe visualizações, centralize negociações no funil CRM e receba aceites digitais pelo celular.",
    eyebrow: "Propoz para Agências",
    headline: "Padronize o envio de propostas e saiba exatamente quais negócios estão abertos.",
    subheadline:
      "Envie propostas com a identidade da agência em minutos, acompanhe aberturas no painel e organize follow-ups pelo CRM integrado.",
    pains: [
      "Cada pessoa do time enviando um modelo diferente de proposta",
      "Orçamentos quentes esquecidos em conversas de WhatsApp",
      "Demora para enviar proposta após a reunião de diagnóstico",
    ],
    sampleWhatsapp:
      "Tivemos a call agora há pouco! Precisam de rebranding, site institucional e gestão inicial de campanhas para o próximo trimestre.",
    sampleProposalTitle: "Escopo Integrado — Marca, Site & Aquisição",
    recommendedSections: [
      "Diagnóstico executivo",
      "Frentes de trabalho e entregáveis por fase",
      "Cronograma visual em semanas",
      "Investimento inicial + recorrente separados",
    ],
    examplePackages: [
      { name: "Fase 1", summary: "Fundação estratégica e posicionamento." },
      { name: "Recomendada", highlight: true, summary: "Implementação completa com acompanhamento." },
      { name: "Growth", summary: "Escopo completo + otimização contínua." },
    ],
    faqs: [
      {
        q: "A marca d'água da Propoz pode ser removida?",
        a: "Sim. No Plano Pro (R$ 39/mês), PDFs e links ficam 100% com a identidade da sua agência.",
      },
      {
        q: "O CRM está integrado às propostas?",
        a: "Sim. Ao criar, enviar, visualizar ou aprovar uma proposta, o status no funil é atualizado automaticamente.",
      },
      {
        q: "É possível cancelar a assinatura quando quiser?",
        a: "Sim. Assinaturas mensais no cartão não têm fidelidade e são gerenciadas direto no Portal Stripe.",
      },
    ],
  },
  {
    slug: "desenvolvedores-web",
    label: "Desenvolvedores Web",
    metaTitle: "Propostas comerciais para Desenvolvedores Web | Propoz",
    metaDescription:
      "Traduza termos técnicos em benefícios claros para o cliente leigo, defina etapas de desenvolvimento e envie link com aprovação digital.",
    eyebrow: "Propoz para Desenvolvedores Web",
    headline: "Traduza o escopo técnico em uma proposta que o cliente entende e aprova.",
    subheadline:
      "Use o botão 'Traduzir tecnicês → cliente leigo' para mostrar valor real em vez de siglas, com cronograma em etapas e critérios claros de entrega.",
    pains: [
      "Cliente travando a decisão por não entender termos como API, DNS ou deploy",
      "Atrasos causados porque o cliente não enviou textos, fotos e acessos",
      "Mudanças de escopo no meio do desenvolvimento sem aditivo",
    ],
    sampleWhatsapp:
      "Preciso de um site rápido com formulário pro WhatsApp e integração com meu sistema. Ainda não tenho os textos prontos.",
    sampleProposalTitle: "Desenvolvimento de Site Profissional & Integrações",
    recommendedSections: [
      "Resumo em linguagem de negócio",
      "Funcionalidades incluídas e fora do escopo",
      "Dependências do cliente (textos, domínio, acessos)",
      "Cronograma em sprints e manutenção opcional",
    ],
    examplePackages: [
      { name: "Landing Page", summary: "Página focada em conversão e WhatsApp." },
      { name: "Recomendada", highlight: true, summary: "Site completo responsivo + SEO técnico base." },
      { name: "Sob Medida", summary: "Site + integrações avançadas + acompanhamento." },
    ],
    faqs: [
      {
        q: "Posso editar o texto em Markdown completo?",
        a: "Sim. O editor permite editar por seções, lado a lado ou diretamente no texto completo.",
      },
      {
        q: "Como funciona a tradução de termos técnicos?",
        a: "Em 1 clique, a IA reescreve siglas técnicas em benefícios práticos sem alterar valores, prazos ou tabelas.",
      },
      {
        q: "Posso exportar em PDF além do link?",
        a: "Sim. Tanto você quanto o cliente podem baixar o PDF formatado em A4.",
      },
    ],
  },
  {
    slug: "gestores-de-trafego",
    label: "Gestores de Tráfego",
    metaTitle: "Propostas comerciais para Gestores de Tráfego Pago | Propoz",
    metaDescription:
      "Separe sua taxa de gestão da verba de anúncios, traduza setup técnico em clareza e acompanhe quando o cliente abre a proposta.",
    eyebrow: "Propoz para Gestores de Tráfego",
    headline: "Separe gestão da verba de mídia e mostre claramente o que você entrega.",
    subheadline:
      "Evite confusão sobre quem paga os anúncios, traduza configurações como Pixel/API em linguagem de negócio e acompanhe cada proposta enviada.",
    pains: [
      "Cliente confundindo seu honorário mensal com o valor investido no Meta/Google",
      "Configuração de rastreamento parecendo 'gasto extra' por falta de explicação simples",
      "Promessas irreais em propostas prontas genéricas",
    ],
    sampleWhatsapp:
      "Fala! Quero anunciar no Instagram e Google pra vender mais na minha loja. Quanto você cobra?",
    sampleProposalTitle: "Gestão Estratégica de Tráfego Pago (Meta & Google)",
    recommendedSections: [
      "Objetivo comercial e funil de captação",
      "Separação clara: taxa de gestão vs verba de mídia",
      "Rastreamento explicado em linguagem simples",
      "Rotina de otimização e relatórios",
    ],
    examplePackages: [
      { name: "1 Canal", summary: "Gestão focada em Meta Ads ou Google Ads." },
      { name: "Recomendada", highlight: true, summary: "Meta + Google com rastreamento e revisão semanal." },
      { name: "Performance", summary: "Múltiplos canais + apoio em criativos e página." },
    ],
    faqs: [
      {
        q: "A proposta separa minha gestão da verba de anúncios?",
        a: "Sim. Você pode deixar a linha recorrente e as observações de mídia totalmente separadas na tabela.",
      },
      {
        q: "Consigo explicar API de Conversões sem assustar o cliente?",
        a: "Sim. O botão de simplificação traduz o tecnicês para linguagem direta focada em entendimento claro.",
      },
      {
        q: "A Propoz promete resultado de vendas nas propostas?",
        a: "Não inventamos garantias falsas. As propostas apresentam processo, entregáveis e escopo de forma transparente.",
      },
    ],
  },
];

export function getAudiencePage(slug: string): AudiencePageData | undefined {
  return AUDIENCE_PAGES.find((p) => p.slug === slug);
}
