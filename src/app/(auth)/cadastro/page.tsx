import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { auth, isGoogleAuthEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Criar conta" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; error?: string }>;
}) {
  const { plano, error } = await searchParams;
  const session = await auth();
  if (session?.user) redirect("/dashboard/propostas/nova");

  const callbackUrl = plano === "pro" ? "/dashboard/plano" : "/dashboard/propostas/nova";
  const googleEnabled = isGoogleAuthEnabled();

  return (
    <AuthForm
      mode="register"
      googleEnabled={googleEnabled}
      callbackUrl={callbackUrl}
      initialError={error}
    />
  );
}
