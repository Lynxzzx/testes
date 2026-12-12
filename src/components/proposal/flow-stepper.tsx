"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { num: 1 as const, label: "Cole a mensagem" },
  { num: 2 as const, label: "Revise o valor" },
  { num: 3 as const, label: "Envie o link" },
];

/**
 * Barra conectada de 3 passos aplicando Gradiente de Meta, Continuidade,
 * Lei de Miller (3 blocos), Posição Serial e Fechamento.
 */
export function FlowStepper({
  step,
  progressPct,
  nudge,
  className,
}: {
  step: 1 | 2 | 3;
  progressPct?: number;
  nudge?: string;
  className?: string;
}) {
  const defaultPct = step === 1 ? 22 : step === 2 ? 66 : 100;
  const pct = Math.max(8, Math.min(100, progressPct ?? defaultPct));
  const isComplete = pct >= 100;

  return (
    <div
      className={cn(
        "rounded-xl border bg-background p-3 shadow-2xs sm:px-4 sm:py-3",
        className
      )}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <ol className="grid flex-1 grid-cols-3 gap-1.5 sm:gap-3">
          {STEPS.map((item) => {
            const done = item.num < step || (item.num === 3 && isComplete);
            const active = item.num === step && !done;

            return (
              <li
                key={item.num}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition-colors",
                  active && "bg-brand/10 font-semibold text-brand",
                  done && "font-medium text-emerald-700",
                  !active && !done && "text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                    done && "bg-emerald-600 text-white",
                    active && "bg-brand text-white",
                    !active && !done && "bg-muted text-muted-foreground"
                  )}
                >
                  {done ? <Check className="size-3" /> : item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </li>
            );
          })}
        </ol>

        {nudge && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center self-start rounded-full border px-2.5 py-1 text-[11px] font-medium sm:self-center",
              isComplete
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
                : "border-brand/25 bg-brand/5 text-brand"
            )}
          >
            {nudge}
          </span>
        )}
      </div>

      {/* Linha contínua de progresso (Gradiente de Meta + Continuidade + Fechamento) */}
      <div
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            isComplete ? "bg-emerald-500" : "bg-brand"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
