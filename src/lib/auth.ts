import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, USE_SECURE_COOKIES } from "@/lib/auth-cookie";
import { CONSENT_COOKIE_NAME } from "@/lib/consent-server";
import { connectDB } from "@/lib/db";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import { User } from "@/models/User";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email e senha",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Senha", type: "password" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.toLowerCase().trim();
      const password = credentials?.password;
      if (!email || !password) return null;

      await connectDB();
      const user = await User.findOne({ email }).select("+passwordHash");
      if (!user || !user.passwordHash) return null;

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return null;

      return {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        image: user.image || null,
      };
    },
  }),
];

export function isGoogleAuthEnabled(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";

if (googleClientId && googleClientSecret) {
  providers.push(
    GoogleProvider({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    })
  );
}

export const AUTH_SECRET =
  process.env.NEXTAUTH_SECRET ||
  process.env.AUTH_SECRET ||
  "propostaai-prod-fallback-secret-configure-nextauth-secret";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  secret: AUTH_SECRET,
  useSecureCookies: USE_SECURE_COOKIES,
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE_NAME,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: USE_SECURE_COOKIES,
      },
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers,
  callbacks: {
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      try {
        const target = new URL(url);
        const base = new URL(baseUrl);
        if (target.origin === base.origin) return url;
        if (
          /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(target.origin) &&
          target.origin !== base.origin
        ) {
          return `${baseUrl}${target.pathname}${target.search}${target.hash}`;
        }
      } catch {}
      return baseUrl;
    },
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        const email = user.email?.toLowerCase().trim();
        if (!email) return false;
        try {
          await connectDB();
          const existing = await User.findOne({ email }).select("+passwordHash").lean();
          const googleName = user.name?.trim() ?? "";

          if (existing) {
            const set: Record<string, unknown> = { onboarded: true, googleLinked: true };
            if (user.image) set.image = user.image;
            if (!existing.name && googleName) set.name = googleName;
            if (!existing.passwordHash) set.provider = "google";
            await User.updateOne({ _id: existing._id }, { $set: set });
          } else {
            let consentVal: "accepted" | "essential" | "" = "";
            try {
              const store = await cookies();
              const raw = store.get(CONSENT_COOKIE_NAME)?.value;
              if (raw === "accepted" || raw === "essential") consentVal = raw;
            } catch {}

            const created = await User.create({
              email,
              name: googleName,
              image: user.image ?? "",
              provider: "google",
              googleLinked: true,
              onboarded: true,
              plan: "free",
              usage: { period: "", count: 0 },
              marketingConsent: consentVal,
              ...(consentVal ? { marketingConsentUpdatedAt: new Date() } : {}),
              company: {
                name: googleName,
                email,
                responsible: googleName,
              },
            });
            if (consentVal === "accepted") {
              sendMetaCapiEvent({
                eventName: "CompleteRegistration",
                eventId: `google_reg_${created._id.toString()}`,
                email,
                userId: created._id.toString(),
                customData: { content_name: "google" },
              }).catch(() => {});
            }
          }
        } catch (err) {
          console.error("[auth] erro ao sincronizar login Google:", err);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, account }) {
      // No primeiro login, resolvemos o ID interno do MongoDB
      if (user) {
        if (account?.provider === "google") {
          await connectDB();
          const dbUser = await User.findOne({ email: user.email?.toLowerCase().trim() }).lean();
          if (dbUser) {
            token.uid = dbUser._id.toString();
            token.name = dbUser.name || user.name || token.name;
            token.picture = dbUser.image || user.image || token.picture;
          }
        } else {
          token.uid = user.id;
          token.name = user.name || token.name;
          token.picture = user.image || token.picture;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.uid) {
        session.user.id = token.uid as string;
      }
      return session;
    },
  },
};

export async function auth() {
  try {
    return await getServerSession(authOptions);
  } catch (err) {
    // No Next.js 15, `DYNAMIC_SERVER_USAGE` é uma exceção de controle interna do framework
    // para marcar a rota como dinâmica durante o build — ela deve ser relançada.
    if ((err as { digest?: string })?.digest === "DYNAMIC_SERVER_USAGE") {
      throw err;
    }
    console.error("[auth] falha ao obter sessão:", err);
    return null;
  }
}

/** Retorna a sessão ou redireciona para o login (Server Components). */
export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user;
}
