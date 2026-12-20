export type VagueBriefCategory =
  | "site"
  | "design"
  | "social"
  | "traffic"
  | "video"
  | "general";

export type VagueBriefAnalysis = {
  isVague: boolean;
  category: VagueBriefCategory;
  reason: string;
  questions: string[];
};

const QUESTIONS_BY_CATEGORY: Record<VagueBriefCategory, string[]> = {
  site: [
    "Qual o objetivo principal do site (apresentar a empresa, gerar chamados no WhatsApp ou vender online)?",
    "Você já tem textos e fotos prontos ou precisa que eu crie junto?",
    "Tem alguma data ideal pra colocar no ar e uma faixa de investimento pensada?",
  ],
  design: [
    "Qual o nome oficial da marca (e já tem algum estilo ou referência que você gosta)?",
    "Onde você vai usar primeiro (Instagram, embalagem, cartão, fachada)?",
    "Pra quando você precisa dos arquivos prontos e qual faixa de valor faz sentido pra você?",
  ],
  social: [
    "Quantos posts e reels por semana você imagina (e você grava os vídeos ou prefere roteiro)?",
    "O foco maior agora é ganhar alcance/seguidores ou gerar pedidos direto no WhatsApp?",
    "Quando quer começar e qual verba mensal você separou pra isso?",
  ],
  traffic: [
    "Qual produto/serviço você quer anunciar primeiro e qual região quer atingir?",
    "Quanto pretende investir por mês direto nos anúncios (fora a minha gestão)?",
    "Você já tem página de vendas/WhatsApp estruturado ou precisa de apoio nisso?",
  ],
  video: [
    "Quantos vídeos você precisa e qual a duração média (reels curtos, YouTube, institucional)?",
    "Você já tem o material gravado ou precisa de roteiro/gravação também?",
    "Qual é a data limite de entrega e se tem alguma referência de edição?",
  ],
  general: [
    "Qual resultado principal você quer alcançar com esse projeto?",
    "O que já está pronto do seu lado (textos, fotos, acessos) e o que eu preciso criar?",
    "Pra quando você precisa entregue e qual faixa de investimento cabe melhor hoje?",
  ],
};

function detectCategory(text: string): VagueBriefCategory {
  if (/\b(site|landing|loja virtual|e-?commerce|wordpress|p[áa]gina)\b/i.test(text)) return "site";
  if (/\b(logo|logotipo|identidade|marca|brand|embalagem|card[áa]pio|banner|arte|design)\b/i.test(text))
    return "design";
  if (/\b(insta|instagram|social media|redes sociais|posts?|reels|tiktok|conte[úu]do)\b/i.test(text))
    return "social";
  if (/\b(tr[áa]fego|an[úu]ncios?|meta ads|google ads|campanha|ads)\b/i.test(text))
    return "traffic";
  if (/\b(v[íi]deo|edi[çc][ãa]o|editor|motion|filme|grava[çc][ãa]o)\b/i.test(text)) return "video";
  return "general";
}

export function detectVagueBrief(raw: string): VagueBriefAnalysis {
  const text = raw.trim();
  const len = text.length;
  const category = detectCategory(text);

  if (len < 8) {
    return { isVague: false, category, reason: "", questions: [] };
  }

  const hasTimeline =
    /\b(\d+\s*(dia|dias|semana|semanas|m[êe]s|meses)|prazo|urgente|amanh[ãa]|hoje|sexta|segunda|ter[çc]a|quarta|quinta|semana que vem|m[êe]s que vem|quinzena)\b/i.test(
      text
    );
  const hasBudget =
    /\b(r\$|\d+(?:[.,]\d+)?\s*(?:mil|k)|or[çc]amento|verba|investimento|teto)\b/i.test(text);
  const hasScopeDetail =
    /\b(preciso de|quero|incluir|quant|posts?|p[áa]ginas?|unidades?|logotipo|embalagem|card[áa]pio|agendamento|whatsapp|seo|google|checkout|estoque)\b/i.test(
      text
    );
  const isPriceOnlyAsk =
    /\b(quanto\s*(custa|fica|cobra|sai)|qual\s*o\s*valor|faz\s*or[çc]amento|me\s*passa\s*um\s*pre[çc]o)\b/i.test(
      text
    );

  const missingCount = [!hasTimeline, !hasBudget, !hasScopeDetail].filter(Boolean).length;
  const isVague = len < 95 || (isPriceOnlyAsk && missingCount >= 2 && len < 140) || (len < 130 && missingCount === 3);

  return {
    isVague,
    category,
    reason:
      len < 55
        ? "Mensagem bem curtinha — sem escopo e prazo, o preço sai chutado."
        : "Faltam detalhes importantes antes de fechar um valor certeiro.",
    questions: QUESTIONS_BY_CATEGORY[category],
  };
}

export function buildClarifyWhatsappMessage(questions: string[]): string {
  const numbered = questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
  return `Oi! Tudo bem? Pra eu te mandar um orçamento certinho (sem valor genérico), me responde rapidinho essas 3 perguntas?\n\n${numbered}\n\nAssim que você me disser, já te envio a proposta pronta!`;
}
