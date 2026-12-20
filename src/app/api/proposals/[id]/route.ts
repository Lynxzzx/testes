import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { extractProposalTotalBrl } from "@/lib/proposal-charts";
import { generateUniqueProposalSlug, slugifySegment } from "@/lib/slug";
import { updateProposalSchema } from "@/lib/validations";
import { Activity } from "@/models/Activity";
import { Proposal } from "@/models/Proposal";

type Ctx = { params: Promise<{ id: string }> };

async function getOwned(id: string, userId: string) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  return Proposal.findOne({ _id: id, user: userId });
}

export async function GET(_req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  const proposal = await getOwned(id, session.user.id);
  if (!proposal) return NextResponse.json({ error: "Proposta não encontrada" }, { status: 404 });

  return NextResponse.json({
    id: proposal._id.toString(),
    title: proposal.title,
    slug: proposal.slug || "",
    status: proposal.status,
    content: proposal.content,
    error: proposal.error,
    updatedAt: proposal.updatedAt,
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;

  const parsed = updateProposalSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const proposal = await getOwned(id, session.user.id);
  if (!proposal) return NextResponse.json({ error: "Proposta não encontrada" }, { status: 404 });
  if (proposal.status === "generating") {
    return NextResponse.json({ error: "A proposta ainda está sendo gerada." }, { status: 409 });
  }

  const prevStatus = proposal.status;
  const { slug: requestedSlug, ...restData } = parsed.data;
  Object.assign(proposal, restData);

  if (requestedSlug !== undefined) {
    const cleanedSlug = slugifySegment(requestedSlug, 48);
    if (cleanedSlug.length >= 2) {
      proposal.slug = await generateUniqueProposalSlug(
        session.user.id,
        cleanedSlug,
        proposal._id.toString()
      );
    }
  }

  if (parsed.data.content !== undefined) {
    const computedVal = extractProposalTotalBrl(parsed.data.content);
    if (computedVal > 0) proposal.dealValue = computedVal;
  }

  if (parsed.data.status && parsed.data.status !== prevStatus) {
    if (parsed.data.status === "sent") {
      if (!proposal.crmStage || proposal.crmStage === "lead" || proposal.crmStage === "created") {
        proposal.crmStage = "sent";
      }
      if (!proposal.sentAt) proposal.sentAt = new Date();
    } else if (parsed.data.status === "approved" || parsed.data.status === "final") {
      proposal.crmStage = "won";
      if (!proposal.approvedAt) proposal.approvedAt = new Date();
    } else if (parsed.data.status === "rejected") {
      proposal.crmStage = "lost";
    } else if (parsed.data.status === "draft") {
      proposal.crmStage = "created";
    }
  }

  await proposal.save();

  if (parsed.data.status && parsed.data.status !== prevStatus) {
    const statusLabels: Record<string, string> = {
      draft: "Rascunho",
      sent: "Enviada / Aguardando",
      approved: "Fechado (Ganho)",
      final: "Fechado (Ganho)",
      rejected: "Perdido",
    };
    Activity.create({
      user: session.user.id,
      ...(proposal.clientId ? { client: proposal.clientId } : {}),
      proposal: proposal._id,
      type: parsed.data.status === "sent" ? "link_sent" : "stage_changed",
      title:
        parsed.data.status === "sent"
          ? "Proposta marcada como Enviada ao cliente"
          : `Status alterado para ${statusLabels[parsed.data.status] ?? parsed.data.status}`,
      description: proposal.title,
    }).catch(() => {});
  }

  return NextResponse.json({
    ok: true,
    updatedAt: proposal.updatedAt,
    slug: proposal.slug || "",
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  await connectDB();
  const res = await Proposal.deleteOne({ _id: id, user: session.user.id });
  if (res.deletedCount === 0) {
    return NextResponse.json({ error: "Proposta não encontrada" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
