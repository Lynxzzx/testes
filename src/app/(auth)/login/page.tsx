import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { auth, isGoogleAuthEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  const session = await auth();
  if (session?.user) redirect("/dashboard/propostas/nova");

  const safeCallback =
    callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/dashboard/propostas/nova";
  const googleEnabled = isGoogleAuthEnabled();

  return (
    <AuthForm
      mode="login"
      googleEnabled={googleEnabled}
      callbackUrl={safeCallback}
      initialError={error}
    />
  );
}
