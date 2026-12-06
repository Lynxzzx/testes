import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";

const handler = NextAuth(authOptions);

type RouteContext = {
  params: Promise<{ nextauth: string[] }>;
};

function syncNextAuthOrigin(req: NextRequest) {
  const rawHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const host = rawHost.split(",")[0]?.trim();
  if (!host) return;

  const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
  if (isLocalHost) return;

  const rawProto = req.headers.get("x-forwarded-proto") || "https";
  const proto = rawProto.split(",")[0]?.trim() === "http" ? "http" : "https";
  const requestOrigin = `${proto}://${host}`;

  const currentUrl = process.env.NEXTAUTH_URL || "";
  const isCurrentLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?/i.test(currentUrl);

  if (!currentUrl || isCurrentLocal || (process.env.VERCEL === "1" && currentUrl !== requestOrigin)) {
    process.env.NEXTAUTH_URL = requestOrigin;
  }
}

export async function GET(req: NextRequest, context: RouteContext) {
  syncNextAuthOrigin(req);
  return handler(req, context);
}

export async function POST(req: NextRequest, context: RouteContext) {
  syncNextAuthOrigin(req);
  return handler(req, context);
}
