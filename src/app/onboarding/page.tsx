import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";

export const metadata: Metadata = { title: "Boas-vindas" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const nextUrl = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard/propostas/nova";
  await getCurrentUser();
  redirect(nextUrl);
}
