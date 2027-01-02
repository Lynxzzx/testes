"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * CTA fixo discreto no mobile que aparece SOMENTE depois que o botão principal
 * da Hero sai da viewport, e se oculta quando algum campo de texto está focado
 * ou enquanto o banner de cookies estiver visível.
 */
export function StickyMobileCta() {
  const [heroHidden, setHeroHidden] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [hasCookieChoice, setHasCookieChoice] = useState(true);

  useEffect(() => {
    try {
      const c = window.localStorage.getItem("propoz_cookie_consent");
      setHasCookieChoice(c === "accepted" || c === "essential");
    } catch {
      setHasCookieChoice(true);
    }

    const onConsent = () => setHasCookieChoice(true);
    window.addEventListener("propoz:consent-changed", onConsent);

    const target = document.getElementById("hero-primary-cta");
    let observer: IntersectionObserver | null = null;
    if (target && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          setHeroHidden(!entry.isIntersecting);
        },
        { threshold: 0.1 }
      );
      observer.observe(target);
    }

    const onFocusIn = (ev: FocusEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        setInputFocused(true);
      }
    };
    const onFocusOut = () => setInputFocused(false);

    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("focusout", onFocusOut);

    return () => {
      observer?.disconnect();
      window.removeEventListener("propoz:consent-changed", onConsent);
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  if (!heroHidden || inputFocused || !hasCookieChoice) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 py-2.5 shadow-lg backdrop-blur sm:hidden"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}
    >
      <Button asChild variant="brand" size="lg" className="h-11 w-full text-sm font-semibold">
        <Link href="/cadastro">
          Criar minha proposta grátis <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}
