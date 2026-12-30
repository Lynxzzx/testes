import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { CONSENT_COOKIE_NAME } from "@/lib/consent-server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

export const runtime = "nodejs";

const consentSchema = z.object({
  consent: z.enum(["accepted", "essential"]),
});

export async function POST(req: Request) {
  const parsed = consentSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Consentimento inválido" }, { status: 400 });
  }

  const { consent } = parsed.data;
  const session = await auth().catch(() => null);
  if (session?.user?.id) {
    await connectDB();
    await User.updateOne(
      { _id: session.user.id },
      {
        $set: {
          marketingConsent: consent,
          marketingConsentUpdatedAt: new Date(),
        },
      }
    ).catch(() => {});
  }

  const res = NextResponse.json({ ok: true, consent });
  res.cookies.set(CONSENT_COOKIE_NAME, consent, {
    path: "/",
    maxAge: 180 * 24 * 60 * 60,
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
