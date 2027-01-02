"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Loader2,
  ShieldAlert,
  Sparkles,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { trackMetaEvent } from "@/lib/tracking";
import { cn } from "@/lib/utils";

type PreviewData = {
  title: string;
  summary: string;
  deliverables: string[];
  timeline: string;
  scopeAlert: string;
  packages: {
    name: string;
    highlight?: boolean;
    summary: string;
    estimate: string;
  }[];
};

const QUICK_EXAMPLES = [
  {
    label: "Designer",
    text: "Oi! Estou abrindo uma cafeteria artesanal e preciso de logotipo, cardápio digital e artes de copo. Ainda não fechei o nome oficial. Quanto fica?",
  },
  {
    label: "Social Media",
    text: "Precisamos de alguém para cuidar do Instagram da clínica: 12 posts por mês, 4 reels curtos e calendário estratégico para gerar chamados no WhatsApp.",
  },
  {
    label: "Site / Tráfego",
    text: "Quero um site rápido para minha oficina aparecer no Google e receber orçamentos no WhatsApp, mais campanhas básicas no Instagram.",
  },
];

export function TryPropozPreview() {
  const router = useRouter();
  const [brief, setBrief] = useState(QUICK_EXAMPLES[0].text);
  const [website, setWebsite] = useState(""); // honeypot
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [source, setSource] = useState<"ai" | "template_fallback" | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        return toast.info("Sua área de transferência está vazia.");
      }
      setBrief(text.trim().slice(0, 600));
      toast.success("Mensagem colada!");
    } catch {
      toast.info("Cole manualmente na caixa de texto (Ctrl+V ou segure para colar).");
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (brief.trim().length < 20) {
      return setError("Escreva ou cole pelo menos 20 caracteres para montar a prévia.");
    }

    setLoading(true);
    trackMetaEvent({
      eventName: "DemoStarted",
      isCustom: true,
      customData: { content_name: "try_propoz_preview" },
    });

    try {
      const res = await fetch("/api/public/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: brief.trim(), website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Não foi possível gerar a prévia agora.");
      }
      setPreview(data.preview);
      setSource(data.source ?? "ai");
      if (typeof data.remaining === "number") setRemaining(data.remaining);
      trackMetaEvent({
        eventName: "DemoCompleted",
        isCustom: true,
        customData: { content_name: data.source ?? "ai" },
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function handleContinueToSignup() {
    try {
      // Mantém apenas no sessionStorage local para o onboarding (nunca envia para marketing)
      window.sessionStorage.setItem("propoz_pending_brief", brief.trim());
    } catch {
      /* ignora se bloqueado */
    }
    router.push("/cadastro");
  }

  return (
    <section id="experimente" className="scroll-mt-20 border-t bg-background py-16 sm:py-22">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-brand">Experimente a Propoz</p>
          <h2 className="mt-2 text-balance text-2xl font-semibold tracking-tight sm:text-4xl">
            Teste com um pedido agora, antes mesmo de criar conta
          </h2>
          <p className="mt-3 text-pretty text-sm text-muted-foreground sm:text-base">
            Escolha um exemplo ou cole uma solicitação fictícia para ver como a Propoz organiza o
            escopo, os pacotes e os alertas.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.05fr] lg:items-start">
          {/* Formulário */}
          <form
            onSubmit={handleGenerate}
            className="rounded-2xl border bg-muted/20 p-4 shadow-xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Solicitação de teste
              </span>
              <button
                type="button"
                onClick={handlePaste}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:text-brand"
              >
                <ClipboardPaste className="size-3.5 text-brand" /> Colar mensagem
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setBrief(ex.text)}
                  className={cn(
                    "min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    brief.trim() === ex.text.trim()
                      ? "border-brand bg-brand/10 text-brand"
                      : "bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <Textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value.slice(0, 600))}
              rows={5}
              placeholder="Cole aqui um pedido de exemplo (até 600 caracteres)..."
              className="mt-3 min-h-32 bg-background text-base leading-relaxed sm:text-sm"
            />

            {/* Honeypot anti-bot invisível */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
            />

            <div className="mt-2 flex items-start justify-between gap-2 text-[11px] text-muted-foreground">
              <span className="inline-flex items-start gap-1">
                <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
                Não insira CPF, telefone ou dados pessoais de clientes nesta prévia pública.
              </span>
              <span className="shrink-0 font-mono">{brief.length}/600</span>
            </div>

            {error && (
              <p className="mt-3 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="brand"
              size="lg"
              disabled={loading}
              className="mt-4 h-12 w-full text-sm font-semibold"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {loading ? "Organizando prévia…" : "Gerar prévia grátis"}
            </Button>

            {remaining !== null && (
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                {remaining} prévia(s) sem cadastro restante(s) nesta hora.
              </p>
            )}
          </form>

          {/* Resultado */}
          <div className="rounded-2xl border bg-background p-4 shadow-sm sm:p-6">
            {!preview ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed bg-muted/15 px-6 py-10 text-center">
                <Sparkles className="size-7 text-brand/70" />
                <p className="mt-3 text-sm font-semibold">Sua prévia vai aparecer aqui</p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                  Toque em &ldquo;Gerar prévia grátis&rdquo; para ver título, resumo, entregas,
                  alerta de escopo e 3 opções de pacote organizadas.
                </p>
                <Link
                  href="/demo"
                  className="mt-4 text-xs font-medium text-brand hover:underline"
                >
                  Ou abra uma proposta completa funcionando →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-brand">
                      {source === "ai"
                        ? "Prévia gerada com IA"
                        : "Prévia demonstrativa estruturada"}
                    </span>
                    <h3 className="text-base font-semibold leading-snug">{preview.title}</h3>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {preview.summary}
                </p>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Entregáveis sugeridos
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs sm:text-sm">
                    {preview.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-muted-foreground">
                    <strong className="text-foreground">Prazo estimado:</strong> {preview.timeline}
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  {preview.packages.map((pkg) => (
                    <div
                      key={pkg.name}
                      className={cn(
                        "rounded-xl border p-3 text-xs",
                        pkg.highlight ? "border-brand bg-brand/5" : "bg-muted/20"
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-foreground">{pkg.name}</span>
                        {pkg.highlight && <Star className="size-3 fill-brand text-brand" />}
                      </div>
                      <p className="mt-1 leading-snug text-muted-foreground">{pkg.summary}</p>
                      <p className="mt-2 font-mono font-semibold text-foreground">{pkg.estimate}</p>
                    </div>
                  ))}
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-950">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                  <span>
                    <strong>Alerta antes de enviar:</strong> {preview.scopeAlert}
                  </span>
                </div>

                <Button
                  type="button"
                  variant="brand"
                  size="lg"
                  onClick={handleContinueToSignup}
                  className="h-12 w-full text-sm font-semibold"
                >
                  Criar conta grátis para editar e enviar <ArrowRight />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
