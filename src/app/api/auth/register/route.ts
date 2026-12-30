import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { readConsentFromCookieHeader } from "@/lib/consent-server";
import { connectDB } from "@/lib/db";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import { registerSchema } from "@/lib/validations";
import { User } from "@/models/User";

export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => ({}));
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const { name, email, password } = parsed.data;
    const acq = raw?.acquisition ?? {};
    const metaEventId =
      typeof raw?.metaEventId === "string" ? raw.metaEventId.slice(0, 120) : "";

    await connectDB();
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "Já existe uma conta com este email. Faça login." },
        { status: 409 }
      );
    }

    const cookieConsent = readConsentFromCookieHeader(req.headers.get("cookie"));
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await User.create({
      name,
      email,
      passwordHash,
      provider: "credentials",
      onboarded: true,
      company: {
        name,
        email,
        responsible: name,
      },
      acquisition: {
        utmSource: typeof acq.utmSource === "string" ? acq.utmSource.slice(0, 100) : "",
        utmMedium: typeof acq.utmMedium === "string" ? acq.utmMedium.slice(0, 100) : "",
        utmCampaign: typeof acq.utmCampaign === "string" ? acq.utmCampaign.slice(0, 150) : "",
        utmContent: typeof acq.utmContent === "string" ? acq.utmContent.slice(0, 150) : "",
        utmTerm: typeof acq.utmTerm === "string" ? acq.utmTerm.slice(0, 150) : "",
        landingPath: typeof acq.landingPath === "string" ? acq.landingPath.slice(0, 160) : "",
      },
      marketingConsent: cookieConsent ?? "",
      ...(cookieConsent ? { marketingConsentUpdatedAt: new Date() } : {}),
    });

    if (cookieConsent === "accepted") {
      const forwarded = req.headers.get("x-forwarded-for") || "";
      const clientIp = forwarded.split(",")[0]?.trim() || req.headers.get("x-real-ip") || undefined;
      const userAgent = req.headers.get("user-agent") || undefined;

      sendMetaCapiEvent({
        eventName: "CompleteRegistration",
        eventId: metaEventId || `reg_${created._id.toString()}`,
        email,
        userId: created._id.toString(),
        clientIp,
        userAgent,
        customData: { content_name: "credentials" },
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, userId: created._id.toString() }, { status: 201 });
  } catch (err) {
    console.error("[register]", err);
    const msg = err instanceof Error && err.message.includes("MONGODB_URI")
      ? "Banco de dados não configurado: adicione MONGODB_URI nas Environment Variables da Vercel."
      : "Erro ao criar conta. Verifique as variáveis de ambiente (MONGODB_URI) na Vercel.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
