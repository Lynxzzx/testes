"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProviders, signIn } from "next-auth/react";
import { Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createEventId, getStoredAcquisition, trackMetaEvent } from "@/lib/tracking";

const ERRORS: Record<string, string> = {
  CredentialsSignin: "Email ou senha incorretos.",
  OAuthSignin: "Não foi possível abrir o login com Google. Tente novamente.",
  OAuthCallback: "Não foi possível concluir o login com Google. Tente novamente.",
  Callback: "Login cancelado ou interrompido. Quando quiser, tente novamente.",
  OAuthCreateAccount: "Não foi possível criar sua conta com Google. Tente novamente.",
  OAuthAccountNotLinked: "Este email já existe com outro método de login.",
  AccessDenied: "Você cancelou o acesso com Google. Pode tentar de novo quando quiser.",
  Default: "Não foi possível entrar. Tente novamente.",
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

export function AuthForm({
  mode,
  googleEnabled,
  callbackUrl,
  initialError,
}: {
  mode: "login" | "register";
  googleEnabled: boolean;
  callbackUrl: string;
  initialError?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"form" | "google" | null>(null);
  const [error, setError] = useState(initialError ? ERRORS[initialError] ?? ERRORS.Default : "");
  const [inAppBrowser, setInAppBrowser] = useState(false);
  const [googleReady, setGoogleReady] = useState(googleEnabled);
  const [isLocalHost, setIsLocalHost] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setInAppBrowser(
        /FBAN|FBAV|Instagram|TikTok|BytedanceWebview|musical_ly|Line\/|MicroMessenger/i.test(
          navigator.userAgent
        )
      );
    }
    if (typeof window !== "undefined") {
      const host = window.location.hostname;
      setIsLocalHost(host === "localhost" || host === "127.0.0.1");
    }
    if (!googleEnabled) {
      let active = true;
      getProviders()
        .then((providers) => {
          if (active && providers?.google) {
            setGoogleReady(true);
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [googleEnabled]);

  async function handleGoogleLogin() {
    setError("");
    setLoading("google");
    try {
      const targetCallback =
        callbackUrl.startsWith("/") && typeof window !== "undefined"
          ? `${window.location.origin}${callbackUrl}`
          : callbackUrl;
      const res = await signIn("google", { callbackUrl: targetCallback });
      if (res?.error) {
        setError(ERRORS[res.error] ?? ERRORS.Default);
        setLoading(null);
      }
    } catch {
      setError("Não foi possível iniciar o login com Google. Tente novamente.");
      setLoading(null);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading("form");
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "");
    const password = String(fd.get("password") ?? "");

    try {
      if (mode === "register") {
        const regEventId = createEventId("reg");
        const acquisition = getStoredAcquisition();
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: fd.get("name"),
            email,
            password,
            acquisition,
            metaEventId: regEventId,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Erro ao criar conta");
        trackMetaEvent({
          eventName: "CompleteRegistration",
          eventId: regEventId,
          customData: { content_name: "credentials" },
          sendCapi: false,
        });
      }

      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result || result.error) throw new Error(ERRORS[result?.error ?? "Default"] ?? ERRORS.CredentialsSignin);

      if (mode === "register") toast.success("Conta criada! Bora montar sua primeira proposta.");
      router.push(callbackUrl);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {mode === "login" ? "Entrar na Propoz" : "Comece grátis em 1 clique"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            Ainda não tem conta?{" "}
            <Link href="/cadastro" className="font-medium text-brand hover:underline">
              Criar conta grátis
            </Link>
          </>
        ) : (
          <>
            Já tem uma conta?{" "}
            <Link href="/login" className="font-medium text-brand hover:underline">
              Entrar
            </Link>
          </>
        )}
      </p>

      {googleReady ? (
        <>
          {inAppBrowser && (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-950">
              <Info className="mt-0.5 size-4 shrink-0 text-amber-700" />
              <p>
                Você abriu pelo TikTok, Instagram ou Facebook. Se o login com Google não abrir
                aqui, use <strong>email e senha logo abaixo</strong> ou toque em{" "}
                <strong>⋯ → Abrir no navegador</strong>.
              </p>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="mt-7 h-12 w-full gap-3 border-border/90 bg-background text-base font-medium shadow-xs hover:bg-muted/50 sm:text-sm"
            size="lg"
            disabled={!!loading}
            onClick={handleGoogleLogin}
          >
            {loading === "google" ? <Loader2 className="size-5 animate-spin" /> : <GoogleIcon />}
            Continuar com Google
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Entra direto na criação de proposta — sem formulários longos.
          </p>
          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> ou usar email e senha <div className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : (
        isLocalHost && (
          <>
            <Button
              type="button"
              variant="outline"
              className="mt-7 h-12 w-full gap-3 border-dashed border-border/90 bg-muted/30 text-base font-medium text-muted-foreground sm:text-sm"
              size="lg"
              disabled
            >
              <GoogleIcon />
              Continuar com Google
            </Button>
            <p className="mt-2 text-center text-xs text-amber-700">
              Ambiente local: preencha <code>GOOGLE_CLIENT_ID</code> e{" "}
              <code>GOOGLE_CLIENT_SECRET</code> no <code>.env.local</code> para testar em localhost.
            </p>
            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" /> ou usar email e senha <div className="h-px flex-1 bg-border" />
            </div>
          </>
        )
      )}

      <form onSubmit={onSubmit} className={googleReady || isLocalHost ? "space-y-4" : "mt-8 space-y-4"}>
        {mode === "register" && (
          <div className="space-y-2">
            <Label htmlFor="name">Seu nome</Label>
            <Input
              id="name"
              name="name"
              placeholder="Como quer ser chamado"
              required
              minLength={2}
              autoComplete="name"
              className="h-12 sm:h-10"
            />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="voce@seusite.com.br"
            required
            autoComplete="email"
            className="h-12 sm:h-10"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder={mode === "register" ? "Mínimo de 8 caracteres" : "••••••••"}
            required
            minLength={mode === "register" ? 8 : undefined}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            className="h-12 sm:h-10"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" variant="brand" className="h-12 w-full text-base sm:h-11 sm:text-sm" size="lg" disabled={!!loading}>
          {loading === "form" && <Loader2 className="animate-spin" />}
          {mode === "login" ? "Entrar com email" : "Criar conta grátis"}
        </Button>
      </form>
    </div>
  );
}
