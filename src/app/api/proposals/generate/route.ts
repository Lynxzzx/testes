import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { AIError, streamChatWithFallback } from "@/lib/ai/openrouter";
import {
  buildProposalMessages,
  computeFastCloseDeadline,
  extractRiskRadarFromOutput,
} from "@/lib/ai/prompts";
import { hasServerMarketingConsent } from "@/lib/consent-server";
import { consumeCredit, refundCredit } from "@/lib/usage";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import { extractProposalTotalBrl } from "@/lib/proposal-charts";
import { ensureUserBrandSlug, generateUniqueProposalSlug } from "@/lib/slug";
import { generateSchema } from "@/lib/validations";
import { Activity } from "@/models/Activity";
import { Client } from "@/models/Client";
import { Proposal } from "@/models/Proposal";
import { User } from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function deriveFallbackTitle(brief: string, clientName?: string): string {
  const firstLine = brief
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\s]+/, "").trim())
    .find(Boolean) ?? "Nova Proposta Comercial";
  const short = firstLine.length > 56 ? `${firstLine.slice(0, 53).trim()}...` : firstLine;
  return clientName?.trim() ? `${clientName.trim()} — ${short}` : short;
}

function extractH1Title(markdown: string): string {
  const m = markdown.match(/^#\s+(.+)$/m);
  return m?.[1]?.replace(/\*\*/g, "").trim().slice(0, 160) ?? "";
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const parsed = generateSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }
  const input = parsed.data;
  const hasExplicitTitle = Boolean(input.title.trim());
  const initialTitle = input.title.trim() || deriveFallbackTitle(input.brief, input.clientName);

  await connectDB();
  const user = await User.findById(userId).lean();
  if (!user) return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });

  // 1) Consome crédito (atômico) antes de chamar a IA
  const ok = await consumeCredit(userId);
  if (!ok) {
    return NextResponse.json(
      {
        error: "Você atingiu o limite de 3 propostas do plano Free este mês. Faça upgrade para o Pro e gere propostas ilimitadas.",
        code: "limit_reached",
      },
      { status: 402 }
    );
  }

  if (input.saveAsDefault) {
    const set: Record<string, string> = {};
    for (const [k, v] of Object.entries(input.company)) set[`company.${k}`] = v;
    await User.updateOne({ _id: userId }, { $set: set });
  }

  // Vincula ou cria automaticamente o cliente na base do CRM
  let linkedClientId: unknown = undefined;
  const trimmedClientName = (input.clientName ?? "").trim();
  if (trimmedClientName) {
    const escaped = trimmedClientName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existingClient = await Client.findOne({
      user: userId,
      $or: [
        { name: new RegExp(`^${escaped}$`, "i") },
        { company: new RegExp(`^${escaped}$`, "i") },
      ],
    })
      .select("_id")
      .lean();

    if (existingClient) {
      linkedClientId = existingClient._id;
    } else {
      const createdClient = await Client.create({
        user: userId,
        name: trimmedClientName,
        company: trimmedClientName,
        temperature: "warm",
      });
      linkedClientId = createdClient._id;
    }
  }

  const resolvedCompany = {
    name: input.company?.name || user.company?.name || user.name || "",
    cnpj: input.company?.cnpj || user.company?.cnpj || "",
    email: input.company?.email || user.company?.email || user.email || "",
    phone: input.company?.phone || user.company?.phone || "",
    website: input.company?.website || user.company?.website || "",
    address: input.company?.address || user.company?.address || "",
    responsible: input.company?.responsible || user.company?.responsible || user.name || "",
    about: input.company?.about || user.company?.about || "",
    differentials: input.company?.differentials || user.company?.differentials || "",
    logo: user.company?.logo ?? "",
    brandColor: user.company?.brandColor || "#4f46e5",
  };

  const [existingValidCount, , initialSlug] = await Promise.all([
    Proposal.countDocuments({ user: userId, status: { $ne: "error" } }),
    ensureUserBrandSlug(userId),
    generateUniqueProposalSlug(userId, initialTitle),
  ]);
  const isFirstProposal = existingValidCount === 0;

  const proposal = await Proposal.create({
    user: userId,
    ...(linkedClientId ? { clientId: linkedClientId } : {}),
    title: initialTitle,
    slug: initialSlug,
    clientName: input.clientName,
    brief: input.brief,
    tone: input.tone,
    customInstructions: input.customInstructions ?? "",
    sections: input.sections,
    suggestMarketPricing: input.suggestMarketPricing ?? false,
    includePackages: input.includePackages ?? false,
    crmStage: "created",
    temperature: "warm",
    fastCloseEnabled: input.fastCloseEnabled ?? false,
    fastCloseWindow: input.fastCloseEnabled ? input.fastCloseWindow : "",
    fastCloseDeadline: input.fastCloseEnabled
      ? computeFastCloseDeadline(input.fastCloseWindow)
      : undefined,
    fastCloseBonus: input.fastCloseEnabled ? input.fastCloseBonus : "",
    company: resolvedCompany,
    status: "generating",
  });

  // 2) Abre o stream com fallback. Erros aqui ainda podem virar resposta JSON.
  let model: string;
  let stream: AsyncGenerator<string>;
  try {
    const userServices = (user.services ?? []).map((s) => ({
      name: s.name,
      price: s.price,
      unit: s.unit as "projeto" | "mensal" | "hora",
      description: s.description ?? "",
    }));
    const messages = buildProposalMessages({
      ...input,
      title: input.title,
      company: resolvedCompany,
      userServices,
    });
    // Não repassamos req.signal: se o usuário sair da página, a geração continua e é salva.
    ({ model, stream } = await streamChatWithFallback(messages));
  } catch (err) {
    await refundCredit(userId);
    const e = err instanceof AIError ? err : new AIError("Erro inesperado na geração.");
    await Proposal.updateOne({ _id: proposal._id }, { status: "error", error: e.message });
    return NextResponse.json(
      { error: e.message, code: e.code, proposalId: proposal._id.toString() },
      { status: e.status === 499 ? 400 : e.status }
    );
  }

  // 3) Faz streaming para o cliente e persiste o resultado ao final
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let content = "";
      let clientOpen = true;
      let lastSave = Date.now();
      try {
        for await (const chunk of stream) {
          content += chunk;
          if (clientOpen) {
            try {
              controller.enqueue(encoder.encode(chunk));
            } catch {
              clientOpen = false; // cliente desconectou — seguimos gerando e salvando
            }
          }
          // Salvamento parcial periódico (resiliência caso a função seja interrompida)
          if (Date.now() - lastSave > 5000) {
            lastSave = Date.now();
            const partialClean = extractRiskRadarFromOutput(content).cleanMarkdown;
            Proposal.updateOne({ _id: proposal._id }, { content: partialClean }).catch(() => {});
          }
        }
        const { cleanMarkdown: finalContent, riskRadar } = extractRiskRadarFromOutput(content);
        if (finalContent.length < 100) throw new AIError("A IA retornou uma resposta muito curta.");
        const dealValue = extractProposalTotalBrl(finalContent);
        const generatedH1 = !hasExplicitTitle ? extractH1Title(finalContent) : "";
        const finalTitle = generatedH1 || initialTitle;
        const finalSlug = generatedH1
          ? await generateUniqueProposalSlug(userId, finalTitle, proposal._id.toString())
          : initialSlug;
        await Proposal.updateOne(
          { _id: proposal._id },
          {
            title: finalTitle,
            slug: finalSlug,
            content: finalContent,
            riskRadar,
            dealValue,
            status: "draft",
            crmStage: "created",
            aiModel: model,
            error: "",
          }
        );
        Activity.create({
          user: userId,
          ...(linkedClientId ? { client: linkedClientId } : {}),
          proposal: proposal._id,
          type: "proposal_created",
          title: "Proposta comercial gerada com IA",
          description: `${finalTitle}${trimmedClientName ? ` · Cliente: ${trimmedClientName}` : ""}`,
        }).catch(() => {});

        if (
          isFirstProposal &&
          hasServerMarketingConsent({
            cookieHeader: req.headers.get("cookie"),
            persistedConsent: (user as { marketingConsent?: string }).marketingConsent,
          })
        ) {
          sendMetaCapiEvent({
            eventName: "FirstProposalCreated",
            eventId: `first_prop_${proposal._id.toString()}`,
            email: user.email,
            userId,
          }).catch(() => {});
        }
      } catch (err) {
        console.error("[generate] erro durante o stream", err);
        const message = err instanceof Error ? err.message : "Falha durante a geração";
        if (content.length > 300) {
          // Conteúdo parcial aproveitável: mantém como rascunho para edição
          const { cleanMarkdown, riskRadar } = extractRiskRadarFromOutput(content);
          await Proposal.updateOne(
            { _id: proposal._id },
            { content: cleanMarkdown, riskRadar, status: "draft", aiModel: model, error: message }
          );
        } else {
          await refundCredit(userId);
          await Proposal.updateOne({ _id: proposal._id }, { status: "error", error: message });
        }
        if (clientOpen) {
          try {
            controller.enqueue(encoder.encode(`\n\n[[ERRO]] ${message}`));
          } catch {}
        }
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      "X-Proposal-Id": proposal._id.toString(),
      "X-AI-Model": model,
      ...(isFirstProposal
        ? {
            "X-First-Proposal": "1",
            "X-First-Proposal-Event-Id": `first_prop_${proposal._id.toString()}`,
          }
        : {}),
    },
  });
}
