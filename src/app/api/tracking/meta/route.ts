import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { hasServerMarketingConsent } from "@/lib/consent-server";
import { connectDB } from "@/lib/db";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import { User } from "@/models/User";

export const runtime = "nodejs";

// Purchase e SubscriptionRenewal SÓ podem ser disparados pelo servidor após verificação Stripe.
const trackingSchema = z.object({
  eventName: z.enum([
    "PageView",
    "DemoStarted",
    "DemoCompleted",
    "CompleteRegistration",
    "FirstProposalCreated",
    "ProposalShared",
    "InitiateCheckout",
  ]),
  eventId: z.string().trim().min(3).max(120),
  sourceUrl: z.string().trim().max(500).optional(),
  fbp: z.string().trim().max(150).optional(),
  fbc: z.string().trim().max(250).optional(),
  customData: z
    .object({
      value: z.number().min(0).max(100_000).optional(),
      currency: z.enum(["BRL", "USD"]).optional(),
      content_name: z.string().trim().max(80).optional(),
      payment_method: z.string().trim().max(32).optional(),
    })
    .strict()
    .optional(),
});

export async function POST(req: Request) {
  const parsed = trackingSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Evento inválido ou não permitido pelo navegador." },
      { status: 400 }
    );
  }

  const session = await auth().catch(() => null);
  let persistedConsent = "";
  if (session?.user?.id) {
    await connectDB();
    const dbUser = await User.findById(session.user.id).select("marketingConsent").lean();
    persistedConsent = (dbUser as { marketingConsent?: string } | null)?.marketingConsent ?? "";
  }

  const allowed = hasServerMarketingConsent({
    cookieHeader: req.headers.get("cookie"),
    persistedConsent,
  });

  if (!allowed) {
    return NextResponse.json({ ok: true, sent: false, reason: "no_consent" });
  }

  const forwarded = req.headers.get("x-forwarded-for") || "";
  const clientIp = forwarded.split(",")[0]?.trim() || req.headers.get("x-real-ip") || undefined;
  const userAgent = req.headers.get("user-agent") || undefined;

  const result = await sendMetaCapiEvent({
    eventName: parsed.data.eventName,
    eventId: parsed.data.eventId,
    sourceUrl: parsed.data.sourceUrl,
    email: session?.user?.email || undefined,
    userId: session?.user?.id || undefined,
    clientIp,
    userAgent,
    fbp: parsed.data.fbp,
    fbc: parsed.data.fbc,
    customData: parsed.data.customData,
  });

  return NextResponse.json({ ok: true, sent: result.sent });
}
