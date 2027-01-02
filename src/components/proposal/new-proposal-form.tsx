"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronDown,
  ClipboardPaste,
  Clock,
  Gift,
  Layers,
  Loader2,
  Lock,
  SlidersHorizontal,
  Sparkles,
  Square,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { CompanyFields } from "@/components/company-fields";
import { Markdown } from "@/components/markdown";
import { AudioBriefInput } from "@/components/proposal/audio-brief-input";
import { BriefThermometer } from "@/components/proposal/brief-thermometer";
import { FlowStepper } from "@/components/proposal/flow-stepper";
import { VagueBriefDetector } from "@/components/proposal/vague-brief-detector";
import { TonePicker } from "@/components/tone-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CompanyValues } from "@/lib/company";
import { DEFAULT_SECTIONS, SECTIONS, type SectionKey, type Tone } from "@/lib/plans";
import { trackMetaEvent } from "@/lib/tracking";
import { cn } from "@/lib/utils";

const TEST_PRESETS = [
  {
    id: "designer",
    chip: "🎨 Testar como Designer",
    title: "Identidade Visual Completa — Nova Cafeteria",
    clientName: "Camila (Cafeteria sem nome definido)",
    brief: `Oi! Tô abrindo uma cafeteria artesanal no mês que vem e preciso de logotipo, cores, cardápio e embalagem. Ainda não decidi o nome oficial da marca, quero ir vendo opções e ajustando até ficar do meu gosto. Preciso pra semana que vem se possível, quanto fica?`,
  },
  {
    id: "social",
    chip: "📱 Testar como Social Media",
    title: "Gestão de Redes Sociais & Reels — Clínica Estética",
    clientName: "Clínica Bella Pele",
    brief: `Oi! Precisamos de alguém pra cuidar do Instagram da clínica com urgência porque temos uma campanha sexta-feira. Quero posts diários, edição de reels, responder directs dos clientes, subir anúncios e tirar fotos quando der. Quanto você cobra por mês?`,
  },
  {
    id: "web",
    chip: "💻 Testar como Web / Tráfego",
    title: "Novo Site + Campanhas de Tráfego — Loja do Lucas",
    clientName: "Lucas (Loja Automotiva)",
    brief: `Fala! Preciso de um site profissional rápido e anúncios no Google/Instagram pra vender mais já nessa quinzena. Ainda não tenho textos nem fotos dos produtos prontos e meu orçamento tá apertado por agora, mas se der resultado fechamos mais coisas depois.`,
  },
];

const FAST_CLOSE_OPTIONS: {
  value: "24h" | "48h" | "3d" | "5d" | "7d";
  label: string;
  hours: number;
}[] = [
  { value: "24h", label: "24 horas", hours: 24 },
  { value: "48h", label: "48 horas", hours: 48 },
  { value: "3d", label: "3 dias", hours: 72 },
  { value: "5d", label: "5 dias", hours: 120 },
  { value: "7d", label: "7 dias", hours: 168 },
];

const BONUS_SUGGESTIONS = [
  "7% de desconto no pagamento à vista via Pix + início imediato",
  "Configuração gratuita do Google Meu Negócio + botão direto pro WhatsApp",
  "30 dias extras de suporte pós-entrega sem custo adicional",
  "Revisão extra incluída para fechamentos até a data limite",
];

const CUSTOM_INSTRUCTION_CHIPS = [
  {
    label: "+ Sem palavras difíceis",
    text: "Explique tudo em linguagem simples e direta, sem termos técnicos complicados.",
  },
  {
    label: "+ Foco em retorno e vendas",
    text: "Destaque como o serviço traz mais clientes, economia de tempo e retorno financeiro.",
  },
  {
    label: "+ Tom próximo e humano",
    text: "Escreva de forma leve, próxima e acolhedora, como uma conversa de WhatsApp profissional.",
  },
  {
    label: "+ Reforçar prazo",
    text: "Deixe claro a importância de aprovar logo para garantir a entrega na data combinada.",
  },
];

type Phase = "form" | "streaming";

export function NewProposalForm({
  defaultClientName = "",
  defaultCompany,
  defaultTone,
  servicesCount = 0,
  usage,
}: {
  defaultClientName?: string;
  defaultCompany: CompanyValues;
  defaultTone: Tone;
  servicesCount?: number;
  usage: { plan: "free" | "pro"; remaining: number | null; canGenerate: boolean };
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState(defaultClientName);
  const [brief, setBrief] = useState("");
  const [tone, setTone] = useState<Tone>(defaultTone);
  const [customInstructions, setCustomInstructions] = useState("");
  const [sections, setSections] = useState<SectionKey[]>(DEFAULT_SECTIONS);
  const [company, setCompany] = useState<CompanyValues>(defaultCompany);
  const [showCustomize, setShowCustomize] = useState(false);
  const [editCompany, setEditCompany] = useState(false);
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [suggestMarketPricing, setSuggestMarketPricing] = useState(true);
  const [includePackages, setIncludePackages] = useState(false);
  const [fastCloseEnabled, setFastCloseEnabled] = useState(false);
  const [fastCloseWindow, setFastCloseWindow] = useState<"24h" | "48h" | "3d" | "5d" | "7d">("48h");
  const [fastCloseBonus, setFastCloseBonus] = useState("");
  const [bonusIdx, setBonusIdx] = useState(0);
  const [highlightSubmit, setHighlightSubmit] = useState(false);

  const [phase, setPhase] = useState<Phase>("form");
  const [output, setOutput] = useState("");
  const [model, setModel] = useState("");
  const [limitReached, setLimitReached] = useState(!usage.canGenerate);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const selectedWindowObj =
    FAST_CLOSE_OPTIONS.find((o) => o.value === fastCloseWindow) ?? FAST_CLOSE_OPTIONS[1];
  const calculatedDeadline = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(Date.now() + selectedWindowObj.hours * 3600_000));

  useEffect(() => {
    if (phase === "streaming") bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [output, phase]);

  // Recupera o pedido testado na prévia "Experimente a Propoz" (apenas sessionStorage local)
  useEffect(() => {
    try {
      const pending = window.sessionStorage.getItem("propoz_pending_brief");
      if (pending && pending.trim().length >= 10) {
        setBrief(pending.trim());
        window.sessionStorage.removeItem("propoz_pending_brief");
        toast.success("Trouxemos o pedido que você testou! Agora é só criar sua proposta completa.");
      }
    } catch {
      /* ignora */
    }
  }, []);

  async function handlePasteBrief() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) return toast.info("Sua área de transferência está vazia.");
      setBrief(text.trim());
      toast.success("Mensagem colada!");
    } catch {
      toast.info("Segure dentro da caixa de texto e toque em Colar (ou Ctrl+V).");
    }
  }

  function applyTestPreset(preset: (typeof TEST_PRESETS)[number]) {
    setTitle(preset.title);
    setClientName(preset.clientName);
    setBrief(preset.brief);
    setHighlightSubmit(true);
    toast.success("Exemplo preenchido! Agora toque em \"Criar proposta agora\".");
    setTimeout(() => {
      submitBtnRef.current?.focus();
    }, 50);
    setTimeout(() => setHighlightSubmit(false), 2600);
  }

  function suggestBonus() {
    setFastCloseBonus(BONUS_SUGGESTIONS[bonusIdx % BONUS_SUGGESTIONS.length]);
    setBonusIdx((i) => i + 1);
    toast.success("Sugestão de bônus preenchida!");
  }

  const toggleSection = (key: SectionKey) =>
    setSections((prev) =>
      prev.includes(key)
        ? prev.filter((s) => s !== key)
        : (Object.keys(SECTIONS) as SectionKey[]).filter((k) => k === key || prev.includes(k))
    );

  function addInstructionChip(chipText: string) {
    setCustomInstructions((prev) => {
      const trimmed = prev.trim();
      if (trimmed.includes(chipText)) return prev;
      return trimmed ? `${trimmed} ${chipText}` : chipText;
    });
  }

  async function runGenerate() {
    if (brief.trim().length < 20) {
      return toast.error("Cole a mensagem do cliente com pelo menos 20 caracteres (ou use um exemplo abaixo).");
    }
    if (!sections.length) return toast.error("Escolha ao menos uma parte da proposta.");

    setPhase("streaming");
    setOutput("");
    setModel("");
    const controller = new AbortController();
    abortRef.current = controller;

    let proposalId: string | null = null;
    try {
      const res = await fetch("/api/proposals/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          clientName: clientName.trim(),
          brief,
          tone,
          customInstructions,
          sections:
            fastCloseEnabled && !sections.includes("termos")
              ? [...sections, "termos"]
              : sections,
          company,
          saveAsDefault,
          suggestMarketPricing,
          includePackages,
          fastCloseEnabled,
          fastCloseWindow,
          fastCloseBonus,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        if (data.code === "limit_reached") setLimitReached(true);
        throw new Error(data.error ?? "Não foi possível montar a proposta.");
      }

      proposalId = res.headers.get("X-Proposal-Id");
      const isFirstProposal = res.headers.get("X-First-Proposal") === "1";
      const firstProposalEventId = res.headers.get("X-First-Proposal-Event-Id") || "";
      setModel(res.headers.get("X-AI-Model") ?? "");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setOutput(text);
      }

      const errIdx = text.indexOf("[[ERRO]]");
      if (errIdx !== -1) {
        const msg = text.slice(errIdx + 8).trim();
        if (errIdx < 300) throw new Error(msg || "Falha durante a geração.");
        toast.warning("Salvamos o que já estava pronto para você terminar de editar.");
      } else {
        if (isFirstProposal && firstProposalEventId) {
          trackMetaEvent({
            eventName: "FirstProposalCreated",
            eventId: firstProposalEventId,
            isCustom: true,
            sendCapi: false,
          });
        }
        toast.success("🎉 Proposta pronta! Agora revise o valor e envie no WhatsApp.");
      }
      router.push(`/dashboard/propostas/${proposalId}`);
      router.refresh();
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        toast.info("Sua proposta continua sendo finalizada e vai aparecer em Propostas enviadas.");
        router.push(proposalId ? `/dashboard/propostas/${proposalId}` : "/dashboard");
        return;
      }
      toast.error((err as Error).message);
      setPhase("form");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runGenerate();
  }

  if (phase === "streaming") {
    return (
      <div className="mt-6 overflow-hidden rounded-2xl border bg-background shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <Loader2 className="size-4 shrink-0 animate-spin text-brand" />
            <span className="font-medium">
              {output ? "Escrevendo sua proposta…" : "Lendo a mensagem do cliente…"}
            </span>
            {model && <span className="hidden truncate text-xs text-muted-foreground sm:inline">· {model}</span>}
          </div>
          <Button variant="ghost" size="sm" onClick={() => abortRef.current?.abort()}>
            <Square className="size-3" /> Parar
          </Button>
        </div>
        <div className="max-h-[70vh] min-h-[320px] overflow-y-auto px-5 py-6 sm:px-10">
          {output ? (
            <Markdown content={output.replace(/\[\[ERRO\]\][\s\S]*$/, "")} streaming />
          ) : (
            <div className="space-y-3">
              {[82, 64, 94, 72, 86, 52].map((w, i) => (
                <div key={i} className="h-3 animate-pulse rounded bg-muted" style={{ width: `${w}%` }} />
              ))}
              <p className="pt-4 text-xs text-muted-foreground">
                Em poucos segundos sua proposta estará pronta para revisar e enviar no WhatsApp.
              </p>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    );
  }

  const briefLen = brief.trim().length;
  const stepProgress = briefLen === 0 ? 15 : briefLen < 60 ? 24 : 33;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="mt-6 space-y-5">
      {/* Barra conectada de 3 passos (Gradiente de Meta + Continuidade + Miller) */}
      <FlowStepper
        step={1}
        progressPct={stepProgress}
        nudge={briefLen >= 20 ? "Tudo pronto! Toque no botão roxo" : undefined}
      />

      {limitReached && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2 text-sm">
            <Lock className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">Você usou as 3 propostas grátis deste mês.</p>
              <p className="text-xs text-muted-foreground">
                Suas propostas já criadas continuam salvas. Seu limite renova dia 1º ou você pode
                liberar uso ilimitado agora.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="brand" className="shrink-0">
            <Link href="/dashboard/plano">Liberar ilimitadas — R$ 39/mês</Link>
          </Button>
        </div>
      )}

      {!limitReached && usage.plan === "free" && usage.remaining === 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/20 bg-brand/5 px-4 py-3 text-xs">
          <span className="text-foreground">
            Esta é sua <strong>última proposta grátis</strong> deste mês (as anteriores continuam
            salvas).
          </span>
          <Link href="/dashboard/plano" className="font-semibold text-brand hover:underline">
            Ver Plano Pro (R$ 39/mês) →
          </Link>
        </div>
      )}

      {/* Foco único central */}
      <section className="rounded-2xl border bg-background p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="brief" className="text-base font-semibold">
            Cole a mensagem do cliente aqui
          </Label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePasteBrief}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:text-brand sm:min-h-8"
            >
              <ClipboardPaste className="size-3.5 text-brand" /> Colar
            </button>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {brief.length > 0 ? `${brief.length.toLocaleString("pt-BR")} caracteres` : "Ctrl + Enter"}
            </span>
          </div>
        </div>

        <Textarea
          id="brief"
          required
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              void runGenerate();
            }
          }}
          placeholder="Cole aqui a mensagem que o cliente mandou no WhatsApp..."
          className="mt-3 min-h-44 resize-y leading-relaxed sm:min-h-52"
        />

        {/* Áudio do WhatsApp → Proposta pronta */}
        <AudioBriefInput
          disabled={limitReached}
          onBriefReady={({ brief: transcribed, clientName: detectedClient }) => {
            setBrief(transcribed);
            if (detectedClient && !clientName.trim()) {
              setClientName(detectedClient);
            }
            setHighlightSubmit(true);
            setTimeout(() => submitBtnRef.current?.focus(), 60);
            setTimeout(() => setHighlightSubmit(false), 2600);
          }}
        />

        {/* Detector de Pedido Vago (3 perguntas prontas antes do preço) */}
        <VagueBriefDetector brief={brief} />

        {/* Botões de Testar em 1 clique */}
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Sem nenhuma mensagem copiada? Teste em 1 clique:
          </p>
          <div className="flex flex-wrap gap-2">
            {TEST_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyTestPreset(preset)}
                className="inline-flex min-h-11 items-center rounded-full border bg-muted/40 px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-brand/10 sm:min-h-9 sm:py-1.5"
              >
                {preset.chip}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3">
          <BriefThermometer
            brief={brief}
            clientName={clientName}
            suggestMarketPricing={suggestMarketPricing}
          />
        </div>

        {/* Toggle simples: 2 ou 3 opções de pacote */}
        <div className="mt-4 space-y-2.5">
          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-muted/20 px-3.5 py-3 text-sm transition-colors hover:bg-muted/40">
            <Checkbox
              checked={includePackages}
              onCheckedChange={(v) => setIncludePackages(v === true)}
            />
            <div className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 font-medium">
                <Layers className="size-4 shrink-0 text-brand" />
                Criar opções: Básica, Recomendada e Completa
              </span>
              <p className="text-xs text-muted-foreground">
                Mostra 3 opções de pacote para o cliente escolher em vez de dizer apenas &ldquo;sim&rdquo; ou &ldquo;não&rdquo;.
              </p>
            </div>
          </label>

          {/* Status enxuto de valores fixos */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Tag className="size-3.5 text-brand" />
              {servicesCount > 0 ? (
                <span>
                  <strong className="text-foreground">{servicesCount} serviço(s)</strong> com preço fixo ativo(s)
                </span>
              ) : (
                <span>Quer que a IA use seus próprios preços?</span>
              )}
            </span>
            <Link href="/dashboard/servicos" className="font-semibold text-brand hover:underline">
              {servicesCount > 0 ? "Editar meus serviços →" : "Cadastrar meus serviços →"}
            </Link>
          </div>
        </div>

        {/* Ação principal */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setShowCustomize((v) => !v)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:justify-start"
          >
            <SlidersHorizontal className="size-4" />
            Personalizar
            <ChevronDown className={cn("size-4 transition-transform", showCustomize && "rotate-180")} />
          </button>

          <Button
            ref={submitBtnRef}
            type="submit"
            size="lg"
            variant="brand"
            disabled={limitReached}
            className={cn(
              "h-12 w-full text-base font-semibold transition-all sm:w-auto sm:px-7",
              highlightSubmit && "ring-4 ring-brand/35"
            )}
          >
            <Sparkles className="size-4" />
            Criar proposta agora
          </Button>
        </div>

        <p className="mt-2.5 text-center text-xs text-muted-foreground sm:text-right">
          {usage.plan === "pro"
            ? "Plano Pro · propostas ilimitadas"
            : `${usage.remaining ?? 0} proposta(s) grátis restante(s) este mês`}
        </p>
      </section>

      {/* Acordeão discreto "Personalizar" */}
      {showCustomize && (
        <section className="space-y-6 rounded-2xl border bg-background p-4 shadow-xs sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="title">Nome da proposta (opcional)</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Deixe vazio para a IA criar"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="client">Nome do cliente (opcional)</Label>
              <Input
                id="client"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ex.: Lucas ou Rede Sorriso"
              />
            </div>
          </div>

          {/* Preço de mercado e Bônus rápido */}
          <div className="space-y-3 border-t pt-5">
            <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-lg border bg-muted/20 px-3.5 py-2.5 text-sm">
              <Checkbox
                checked={suggestMarketPricing}
                onCheckedChange={(v) => setSuggestMarketPricing(v === true)}
                className="mt-0.5"
              />
              <div>
                <span className="font-medium">Sugerir preço de mercado se o cliente não falou quanto quer gastar</span>
                <p className="text-xs text-muted-foreground">
                  Evita mandar &ldquo;valor a definir&rdquo; e mostra o retorno financeiro antes do preço.
                </p>
              </div>
            </label>

            <div className="rounded-lg border bg-muted/20 p-3.5">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <Checkbox
                  checked={fastCloseEnabled}
                  onCheckedChange={(v) => {
                    const enabled = v === true;
                    setFastCloseEnabled(enabled);
                    if (enabled && !sections.includes("termos")) {
                      setSections((prev) => [...prev, "termos"]);
                    }
                  }}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Gift className="size-3.5 text-brand" />
                    Dar bônus ou desconto se fechar rápido
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Cria um destaque especial com data limite para o cliente aprovar logo.
                  </p>
                </div>
              </label>

              {fastCloseEnabled && (
                <div className="mt-4 space-y-4 border-t pt-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label className="text-xs">Prazo do bônus</Label>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-brand">
                        <Clock className="size-3" />
                        Válido até {calculatedDeadline}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {FAST_CLOSE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setFastCloseWindow(opt.value)}
                          className={cn(
                            "min-h-10 rounded-md border px-3 py-1.5 text-xs font-medium transition-all sm:min-h-8",
                            fastCloseWindow === opt.value
                              ? "border-brand bg-brand text-white"
                              : "bg-background text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label htmlFor="fast-bonus" className="text-xs">
                        Qual benefício oferecer? (opcional)
                      </Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={suggestBonus}
                        className="h-7 px-2 text-xs font-medium text-brand hover:bg-brand/10 hover:text-brand"
                      >
                        <Sparkles className="size-3" />
                        Sugerir bônus
                      </Button>
                    </div>
                    <Input
                      id="fast-bonus"
                      value={fastCloseBonus}
                      onChange={(e) => setFastCloseBonus(e.target.value)}
                      placeholder="Ex.: 5% de desconto no Pix (vazio = IA sugere)"
                      className="bg-background"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tom e instruções */}
          <div className="space-y-4 border-t pt-5">
            <div>
              <h3 className="text-sm font-semibold">Jeito de escrever</h3>
              <div className="mt-3">
                <TonePicker value={tone} onChange={setTone} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="custom-instructions">Pedido especial para a IA (opcional)</Label>
              <Textarea
                id="custom-instructions"
                rows={2}
                maxLength={1000}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="Ex.: Escreva de forma simples, sem palavras difíceis, focando em resultado rápido."
                className="min-h-20 resize-y"
              />
              <div className="flex flex-wrap gap-1.5">
                {CUSTOM_INSTRUCTION_CHIPS.map((chip) => {
                  const active = customInstructions.includes(chip.text);
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => addInstructionChip(chip.text)}
                      className={cn(
                        "min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-brand/40 bg-brand/10 text-brand"
                          : "bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Seções */}
          <div className="border-t pt-5">
            <h3 className="text-sm font-semibold">Partes da proposta</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {(Object.keys(SECTIONS) as SectionKey[]).map((key) => (
                <label
                  key={key}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent/50",
                    sections.includes(key) && "border-brand/30 bg-brand/5"
                  )}
                >
                  <Checkbox checked={sections.includes(key)} onCheckedChange={() => toggleSection(key)} />
                  {SECTIONS[key]}
                </label>
              ))}
            </div>
          </div>

          {/* Dados da empresa (opcional) */}
          <div className="border-t pt-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
                  <Building2 className="size-4 text-muted-foreground" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">Seus dados ou empresa (opcional)</h3>
                  <p className="truncate text-xs text-muted-foreground">
                    {company.name || "Você pode configurar depois em Conta e marca"}
                  </p>
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditCompany((v) => !v)}>
                {editCompany ? "Fechar" : "Editar"}
                <ChevronDown className={cn("transition-transform", editCompany && "rotate-180")} />
              </Button>
            </div>
            {editCompany && (
              <div className="mt-5 space-y-4 border-t pt-5">
                <CompanyFields value={company} onChange={setCompany} compact />
                <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={saveAsDefault} onCheckedChange={(v) => setSaveAsDefault(v === true)} />
                  Salvar como padrão na minha conta
                </label>
              </div>
            )}
          </div>
        </section>
      )}
    </form>
  );
}
