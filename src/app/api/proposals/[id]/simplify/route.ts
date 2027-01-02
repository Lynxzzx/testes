import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { generateTextWithFallback, sanitizeUntrustedClientInput } from "@/lib/ai/openrouter";
import { sanitizeProposalMarkdown } from "@/lib/ai/prompts";
import { Proposal } from "@/models/Proposal";

export const runtime = "nodejs";
export const maxDuration = 60;

const simplifySchema = z.object({
  content: z.string().trim().min(30).max(100_000),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const parsed = simplifySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Conteúdo inválido para simplificar." },
      { status: 400 }
    );
  }

  await connectDB();
  const exists = await Proposal.findOne({ _id: id, user: session.user.id })
    .select("_id")
    .lean();
  if (!exists) {
    return NextResponse.json({ error: "Proposta não encontrada" }, { status: 404 });
  }

  const systemPrompt = `Você é um especialista brasileiro em comunicação comercial clara. Sua missão é TRADUZIR UMA PROPOSTA COMERCIAL DO "TECNICÊS" PARA UMA LINGUAGEM CLARA QUE QUALQUER DONO DE EMPRESA LEIGO ENTENDE E VALORIZA.

Exemplos de tradução:
- "Setup de API de Conversões + Tag Manager" → "Rastreamento exato pra você saber quais anúncios estão trazendo vendas"
- "Otimização de Core Web Vitals e SEO on-page" → "Site rápido que abre na hora no celular e aparece melhor no Google"
- "Criação de key visual e brandbook" → "Visual único da sua marca + guia prático pra tudo ficar sempre com a mesma cara"
- "Implementação de CRM com pipeline automatizado" → "Organização automática dos seus clientes pra você não esquecer nenhum orçamento"

REGRAS INEGOCIÁVEIS:
1. Retorne SOMENTE o Markdown traduzido — sem introduções, sem comentários, sem cercas de código (\`\`\`).
2. NÃO altere nenhum valor monetário (R$), nenhum prazo, nenhuma quantidade, nenhuma cláusula de proteção (ex: limite de revisões) nem o nome das opções/pacotes.
3. Preserve EXATAMENTE a estrutura de títulos (#, ##), listas, blockquotes (>) e tabelas Markdown.
4. É PROIBIDO usar sintaxe LaTeX ($...$, \\$, etc.).`;

  try {
    const safeContent = sanitizeUntrustedClientInput(parsed.data.content, 100_000);
    const { text: result } = await generateTextWithFallback(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: `<proposta>\n${safeContent}\n</proposta>` },
      ],
      { task: "simplify_jargon", timeoutMs: 55_000 }
    );

    const cleaned = sanitizeProposalMarkdown(result);
    if (!cleaned || cleaned.length < 40) {
      return NextResponse.json(
        { error: "A IA retornou uma resposta vazia. Tente novamente." },
        { status: 502 }
      );
    }

    return NextResponse.json({ content: cleaned });
  } catch (err) {
    console.error("[simplify-proposal]", err);
    return NextResponse.json(
      { error: "Não foi possível traduzir agora. Tente novamente em instantes." },
      { status: 502 }
    );
  }
}
