import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { streamChatWithFallback } from "@/lib/ai/openrouter";

export const runtime = "nodejs";
export const maxDuration = 45;

const schema = z.object({
  brief: z.string().trim().min(5).max(1500),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Envie a mensagem do cliente." }, { status: 400 });
  }

  try {
    const { stream } = await streamChatWithFallback([
      {
        role: "system",
        content: `Você é um freelancer experiente brasileiro ajudando outro profissional a qualificar um pedido vago no WhatsApp antes de passar preço.
Retorne APENAS um array JSON com EXATAMENTE 3 perguntas curtas, humanas e diretas (no máximo 140 caracteres cada), prontas para colar no WhatsApp.
Exemplo de formato: ["Pergunta 1?", "Pergunta 2?", "Pergunta 3?"]`,
      },
      {
        role: "user",
        content: `Pedido vago recebido do cliente:\n"""\n${parsed.data.brief}\n"""\n\nGere as 3 melhores perguntas curtas para enviar antes do preço:`,
      },
    ]);

    let raw = "";
    for await (const chunk of stream) raw += chunk;

    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) {
      throw new Error("Não foi possível gerar as perguntas.");
    }
    const list = JSON.parse(match[0]) as unknown[];
    const questions = list
      .filter((q): q is string => typeof q === "string" && q.trim().length > 5)
      .slice(0, 3)
      .map((q) => q.trim());

    if (questions.length < 3) {
      throw new Error("Resposta incompleta da IA.");
    }

    return NextResponse.json({ questions });
  } catch (err) {
    console.error("[clarify-questions]", err);
    return NextResponse.json(
      { error: "Não foi possível adaptar agora. Use as 3 perguntas sugeridas!" },
      { status: 502 }
    );
  }
}
