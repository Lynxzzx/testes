import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { RESERVED_BRAND_SLUGS, slugifySegment } from "@/lib/slug";
import { getUsage } from "@/lib/usage";
import { updateUserSchema } from "@/lib/validations";
import { User } from "@/models/User";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  await connectDB();
  const user = await User.findById(session.user.id).lean();
  if (!user) return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });

  return NextResponse.json({
    name: user.name,
    email: user.email,
    brandSlug: user.brandSlug || "",
    plan: user.plan,
    company: user.company,
    services: user.services ?? [],
    preferences: user.preferences,
    usage: getUsage(user),
  });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const parsed = updateUserSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }
  const { name, brandSlug, company, services, logo, brandColor, tone, onboarded } = parsed.data;

  await connectDB();
  const set: Record<string, unknown> = {};
  if (brandSlug !== undefined) {
    const clean = slugifySegment(brandSlug, 40);
    if (clean) {
      if (clean.length < 2) {
        return NextResponse.json(
          { error: "O endereço precisa ter ao menos 2 caracteres." },
          { status: 400 }
        );
      }
      if (RESERVED_BRAND_SLUGS.has(clean)) {
        return NextResponse.json(
          { error: "Esse endereço é reservado. Escolha outro." },
          { status: 400 }
        );
      }
      const existingOwner = await User.findOne({
        brandSlug: clean,
        _id: { $ne: session.user.id },
      })
        .select("_id")
        .lean();
      if (existingOwner) {
        return NextResponse.json(
          { error: "Esse endereço já está em uso. Tente outro nome." },
          { status: 409 }
        );
      }
      set.brandSlug = clean;
    } else {
      set.brandSlug = "";
    }
  }
  if (name !== undefined) set.name = name;
  if (tone !== undefined) set["preferences.tone"] = tone;
  if (onboarded !== undefined) set.onboarded = onboarded;
  if (services !== undefined) set.services = services;
  if (logo !== undefined) set["company.logo"] = logo;
  if (brandColor !== undefined) set["company.brandColor"] = brandColor;
  if (company) {
    for (const [key, value] of Object.entries(company)) {
      if (value !== undefined) set[`company.${key}`] = value;
    }
  }

  await User.updateOne({ _id: session.user.id }, { $set: set });
  return NextResponse.json({ ok: true, brandSlug: set.brandSlug });
}
