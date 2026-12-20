"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, HelpCircle, Loader2, MessageCircle, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buildClarifyWhatsappMessage, detectVagueBrief } from "@/lib/vague-brief";

export function VagueBriefDetector({ brief }: { brief: string }) {
  const analysis = useMemo(() => detectVagueBrief(brief), [brief]);
  const [dismissedForLen, setDismissedForLen] = useState<number | null>(null);
  const [aiQuestions, setAiQuestions] = useState<string[] | null>(null);
  const [aiForBrief, setAiForBrief] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (brief.trim() !== aiForBrief) {
      setAiQuestions(null);
    }
  }, [brief, aiForBrief]);

  if (!analysis.isVague || dismissedForLen === brief.trim().length) {
    return null;
  }

  const questions = aiQuestions ?? analysis.questions;
  const whatsappText = buildClarifyWhatsappMessage(questions);

  async function handleCopy() {
    await navigator.clipboard.writeText(whatsappText);
    setCopied(true);
    toast.success("3 perguntas copiadas! Cole no WhatsApp pro cliente responder.");
    setTimeout(() => setCopied(false), 2200);
  }

  function handleSendWhatsapp() {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(whatsappText)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleRefineWithAi() {
    setLoadingAi(true);
    try {
      const res = await fetch("/api/proposals/clarify-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.questions)) {
        throw new Error(data.error ?? "Não foi possível adaptar as perguntas.");
      }
      setAiQuestions(data.questions);
      setAiForBrief(brief.trim());
      toast.success("Perguntas adaptadas com IA!");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoadingAi(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/5 p-3.5 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <HelpCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <div>
            <p className="text-xs font-semibold text-amber-950 sm:text-sm">
              Pedido muito vago — evite mandar preço genérico
            </p>
            <p className="text-[11px] text-amber-800/90">
              {analysis.reason} Mande essas 3 perguntas curtas antes:
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissedForLen(brief.trim().length)}
          className="rounded-md p-1 text-amber-700/70 hover:bg-amber-500/10 hover:text-amber-900"
          aria-label="Ignorar aviso"
          title="Ignorar"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <ol className="mt-2.5 space-y-1.5 rounded-lg border border-amber-500/20 bg-white/80 p-3 text-xs text-slate-800">
        {questions.map((q, idx) => (
          <li key={idx} className="flex gap-2 leading-relaxed">
            <span className="font-mono font-semibold text-amber-700">{idx + 1}.</span>
            <span>{q}</span>
          </li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={handleSendWhatsapp}
          className="min-h-9 bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <MessageCircle className="size-3.5" /> Mandar no WhatsApp
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="min-h-9 border-amber-500/35 bg-white text-xs text-amber-900 hover:bg-amber-50"
        >
          {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
          Copiar 3 perguntas
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleRefineWithAi}
          disabled={loadingAi}
          className="min-h-9 text-xs text-amber-900 hover:bg-amber-500/10"
        >
          {loadingAi ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Sparkles className="size-3.5" />
          )}
          Adaptar com IA
        </Button>
      </div>

      <p className="mt-2 text-[11px] text-amber-800/80">
        Depois que o cliente responder, cole a resposta aqui em cima pra gerar a proposta certeira.
      </p>
    </div>
  );
}
