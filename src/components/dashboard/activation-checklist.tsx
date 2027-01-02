"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, X } from "lucide-react";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "propoz_activation_dismissed";

export function ActivationChecklist({
  hasProposal,
  hasBrand,
  hasShared,
  hasViewed,
}: {
  hasProposal: boolean;
  hasBrand: boolean;
  hasShared: boolean;
  hasViewed: boolean;
}) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  const steps = [
    {
      done: hasProposal,
      label: "Criar sua primeira proposta",
      href: "/dashboard/propostas/nova",
      cta: "Criar",
    },
    {
      done: hasBrand,
      label: "Personalizar com sua marca (opcional)",
      href: "/dashboard/configuracoes",
      cta: "Configurar",
    },
    {
      done: hasShared,
      label: "Compartilhar o link com o cliente",
      href: hasProposal ? "/dashboard" : "/dashboard/propostas/nova",
      cta: "Ver link",
    },
    {
      done: hasViewed,
      label: "Acompanhar visualizações no painel",
      href: "/dashboard",
      cta: "Acompanhar",
    },
    {
      done: false,
      label: "Conhecer a aprovação digital no celular",
      href: "/demo",
      cta: "Ver demo",
    },
  ];

  const completed = steps.filter((s) => s.done).length;
  const pct = Math.round((completed / steps.length) * 100);

  if (dismissed || completed >= 4) return null;

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignora */
    }
  }

  return (
    <section className="mt-6 rounded-2xl border bg-background p-4 shadow-xs sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Primeiros passos · {completed} de {steps.length}
          </p>
          <h2 className="mt-0.5 text-sm font-semibold sm:text-base">
            Ative sua Propoz no seu ritmo
          </h2>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Ocultar checklist"
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-brand transition-all duration-300"
          style={{ width: `${Math.max(10, pct)}%` }}
        />
      </div>

      <ul className="mt-3.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s) => (
          <li key={s.label}>
            <Link
              href={s.href}
              className={cn(
                "flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors hover:border-brand/40",
                s.done ? "border-emerald-500/25 bg-emerald-500/5 text-emerald-900" : "bg-muted/20"
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                {s.done ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="size-4 shrink-0 text-muted-foreground/60" />
                )}
                <span className={cn("truncate", s.done && "line-through opacity-80")}>
                  {s.label}
                </span>
              </span>
              {!s.done && (
                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-brand">
                  {s.cta} <ArrowRight className="size-3" />
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
