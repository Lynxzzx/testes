import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Proposal } from "@/models/Proposal";

export const runtime = "nodejs";

const MAX_DATA_URL_LENGTH = 3_600_000; // ~2.6 MB binário

const saveIntroMediaSchema = z.object({
  type: z.enum(["audio", "video"]),
  dataUrl: z
    .string()
    .min(30)
    .max(MAX_DATA_URL_LENGTH, "Arquivo muito grande (grave até 30 segundos ou use até 2,5 MB)."),
  durationSec: z.number().min(0).max(40),
  caption: z.string().trim().max(140).optional().default(""),
});

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const parsed = saveIntroMediaSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Mídia inválida." },
      { status: 400 }
    );
  }

  const { type, dataUrl, durationSec, caption } = parsed.data;
  const expectedPrefix = type === "audio" ? /^data:audio\/[a-z0-9.+-]+;base64,/i : /^data:video\/[a-z0-9.+-]+;base64,/i;
  if (!expectedPrefix.test(dataUrl)) {
    return NextResponse.json(
      { error: `Formato de ${type === "audio" ? "áudio" : "vídeo"} inválido.` },
      { status: 400 }
    );
  }

  await connectDB();
  const res = await Proposal.updateOne(
    { _id: id, user: session.user.id },
    {
      $set: {
        introMedia: {
          type,
          dataUrl,
          durationSec: Math.min(35, Math.max(0, Math.round(durationSec))),
          caption,
        },
      },
    }
  );

  if (res.matchedCount === 0) {
    return NextResponse.json({ error: "Proposta não encontrada" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    introMedia: {
      type,
      dataUrl,
      durationSec: Math.min(35, Math.max(0, Math.round(durationSec))),
      caption,
    },
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  await connectDB();
  const res = await Proposal.updateOne(
    { _id: id, user: session.user.id },
    {
      $set: {
        introMedia: { type: "", dataUrl: "", durationSec: 0, caption: "" },
      },
    }
  );

  if (res.matchedCount === 0) {
    return NextResponse.json({ error: "Proposta não encontrada" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
