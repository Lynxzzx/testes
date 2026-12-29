"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCookieConsent, setCookieConsent } from "@/lib/tracking";

export function CookieConsentBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Não exibe aviso de marketing dentro de páginas de propostas de clientes nem no dashboard
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/p/")) {
      setVisible(false);
      return;
    }
    const existing = getCookieConsent();
    setVisible(existing === null);
  }, [pathname]);

  if (!visible) return null;

  function choose(val: "accepted" | "essential") {
    setCookieConsent(val);
    setVisible(false);
  }

  return (
    <div
      role="dialog"
      aria-label="Preferências de cookies"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl border bg-background/95 p-4 shadow-lg backdrop-blur sm:inset-x-4 sm:bottom-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" />
          <p>
            Usamos cookies essenciais para seu login funcionar e, se você aceitar, cookies de
            mensuração para melhorar nossos anúncios (nunca compartilhamos o texto das suas
            propostas).{" "}
            <Link href="/privacidade" className="font-medium text-brand hover:underline">
              Saiba mais
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => choose("essential")}
            className="min-h-9 flex-1 text-xs sm:flex-initial"
          >
            Apenas essenciais
          </Button>
          <Button
            type="button"
            variant="brand"
            size="sm"
            onClick={() => choose("accepted")}
            className="min-h-9 flex-1 text-xs sm:flex-initial"
          >
            Aceitar
          </Button>
        </div>
      </div>
    </div>
  );
}
