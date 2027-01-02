"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Columns2,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  Eye,
  LayoutList,
  Link2,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  PartyPopper,
  PencilLine,
  Save,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { StatusSelect, type ProposalStatus } from "@/components/dashboard/status-badge";
import { Markdown } from "@/components/markdown";
import { FlowStepper } from "@/components/proposal/flow-stepper";
import { IntroMediaRecorder } from "@/components/proposal/intro-media-recorder";
import { RiskRadarCard } from "@/components/proposal/risk-radar-card";
import { SectionEditor } from "@/components/proposal/section-editor";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { RiskRadarItem } from "@/lib/ai/prompts";
import { extractProposalTotalBrl, formatBrl } from "@/lib/proposal-charts";
import type { IntroMediaPayload } from "@/lib/public-proposal-loader";
import { buildPublicProposalPath } from "@/lib/slug-shared";
import { hasFiredOnce, markFiredOnce, trackMetaEvent } from "@/lib/tracking";
import { cn, formatDate } from "@/lib/utils";

type ProposalData = {
  id: string;
  title: string;
  slug?: string;
  brandSlug?: string;
  userAvatar?: string;
  introMedia?: IntroMediaPayload | null;
  clientName: string;
  brief?: string;
  content: string;
  riskRadar?: RiskRadarItem[];
  status: ProposalStatus;
  tone: string;
  aiModel: string;
  error: string;
  createdAt: string;
  updatedAt: string;
  viewCount?: number;
  lastViewedAt?: string | null;
  approvedAt?: string | null;
  approvedByName?: string;
  company: {
    name?: string;
    cnpj?: string;
    email?: string;
    phone?: string;
    website?: string;
    address?: string;
    logo?: string;
    brandColor?: string;
  };
  watermark: boolean;
};

type ViewMode = "preview" | "sections" | "edit" | "split";

function buildDefaultWhatsappMessage(opts: {
  publicPath: string;
  clientName?: string;
  title: string;
  origin?: string;
}): string {
  const greeting = opts.clientName?.trim()
    ? `Oi, ${opts.clientName.trim()}!`
    : "Oi!";
  const link = opts.origin ? `${opts.origin}${opts.publicPath}` : opts.publicPath;
  return `${greeting} Montei sua proposta certinha aqui, dá uma olhada: ${link}`;
}

export function ProposalEditor({ initial }: { initial: ProposalData }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug ?? "");
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState(initial.slug ?? "");
  const [content, setContent] = useState(initial.content);
  const [status, setStatus] = useState<ProposalStatus>(initial.status);
  const [error, setError] = useState(initial.error);
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt);

  const [mode, setMode] = useState<ViewMode>("sections");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [simplifying, setSimplifying] = useState(false);
  const [beforeSimplifyContent, setBeforeSimplifyContent] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWhats, setCopiedWhats] = useState(false);

  const autoSaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const justSavedRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isApproved = status === "approved" || status === "final";

  const publicPath = useMemo(
    () =>
      buildPublicProposalPath({
        id: initial.id,
        brandSlug: initial.brandSlug,
        slug,
      }),
    [initial.id, initial.brandSlug, slug]
  );

  const totalBrl = useMemo(() => extractProposalTotalBrl(content), [content]);
  const [whatsMessage, setWhatsMessage] = useState(() =>
    buildDefaultWhatsappMessage({
      publicPath: buildPublicProposalPath({
        id: initial.id,
        brandSlug: initial.brandSlug,
        slug: initial.slug,
      }),
      clientName: initial.clientName,
      title: initial.title,
    })
  );
  const [whatsEdited, setWhatsEdited] = useState(false);

  useEffect(() => {
    if (!whatsEdited) {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setWhatsMessage(
        buildDefaultWhatsappMessage({
          publicPath,
          clientName: initial.clientName,
          title,
          origin,
        })
      );
    }
  }, [title, publicPath, initial.clientName, whatsEdited]);

  // Se a proposta ainda estiver gerando em background, busca atualizações periodicamente
  useEffect(() => {
    if (status !== "generating") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/proposals/${initial.id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.content) setContent(data.content);
        if (data.status && data.status !== "generating") {
          setStatus(data.status);
          setError(data.error ?? "");
          setUpdatedAt(data.updatedAt);
          router.refresh();
        }
      } catch {
        /* ignora falhas momentâneas de rede */
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [status, initial.id, router]);

  const saveChanges = useCallback(
    async (
      nextStatus?: "draft" | "sent" | "approved" | "rejected",
      silent = false
    ): Promise<boolean> => {
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
        autoSaveRef.current = null;
      }
      setSaving(true);
      try {
        const res = await fetch(`/api/proposals/${initial.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim() || initial.title,
            content,
            ...(nextStatus ? { status: nextStatus } : {}),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Erro ao salvar alterações");
        if (nextStatus) setStatus(nextStatus);
        setDirty(false);
        setJustSaved(true);
        if (justSavedRef.current) clearTimeout(justSavedRef.current);
        justSavedRef.current = setTimeout(() => setJustSaved(false), 2500);
        if (data.updatedAt) setUpdatedAt(data.updatedAt);
        if (!silent) toast.success("Alterações salvas!");
        router.refresh();
        return true;
      } catch (err) {
        toast.error((err as Error).message);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [content, initial.id, initial.title, router, title]
  );

  // Auto-save inteligente em 900ms (Limiar de Doherty + Lei de Tesler)
  useEffect(() => {
    if (!dirty || saving || status === "generating") return;
    autoSaveRef.current = setTimeout(() => {
      void saveChanges(undefined, true);
    }, 900);
    return () => {
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
        autoSaveRef.current = null;
      }
    };
  }, [dirty, saving, status, saveChanges]);

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      if (dirty) {
        const ok = await saveChanges(undefined, true);
        if (!ok) return;
      }
      const res = await fetch(`/api/proposals/${initial.id}/pdf`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Falha ao gerar o PDF.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      a.download = match?.[1] ?? "proposta.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("PDF baixado com sucesso!");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDownloading(false);
    }
  }

  async function handleDuplicate() {
    setDuplicating(true);
    try {
      if (dirty) await saveChanges(undefined, true);
      const res = await fetch(`/api/proposals/${initial.id}/duplicate`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.id) throw new Error(data.error ?? "Erro ao duplicar proposta.");
      toast.success("Proposta duplicada!");
      router.push(`/dashboard/propostas/${data.id}`);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
      setDuplicating(false);
    }
  }

  async function handleCopyPublicLink() {
    if (dirty || status === "draft") {
      await saveChanges(status === "draft" ? "sent" : undefined, true);
    }
    const url = `${window.location.origin}${publicPath}`;
    await navigator.clipboard.writeText(url);
    const shareKey = `propoz_shared_${initial.id}`;
    if (!hasFiredOnce(shareKey)) {
      markFiredOnce(shareKey);
      trackMetaEvent({
        eventName: "ProposalShared",
        eventId: `share_${initial.id}`,
        isCustom: true,
        customData: { content_name: "copy_link" },
      });
    }
    setCopiedLink(true);
    toast.success("Link copiado! Agora é só colar para o cliente.");
    setTimeout(() => setCopiedLink(false), 2500);
  }

  async function handleSendWhatsApp() {
    if (dirty || status === "draft") {
      await saveChanges(status === "draft" ? "sent" : undefined, true);
    }
    const shareKey = `propoz_shared_${initial.id}`;
    if (!hasFiredOnce(shareKey)) {
      markFiredOnce(shareKey);
      trackMetaEvent({
        eventName: "ProposalShared",
        eventId: `share_${initial.id}`,
        isCustom: true,
        customData: { content_name: "whatsapp" },
      });
    }
    const origin = window.location.origin;
    const msg = whatsEdited
      ? whatsMessage
      : buildDefaultWhatsappMessage({
          publicPath,
          clientName: initial.clientName,
          title,
          origin,
        });
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  async function handleSaveSlug() {
    const clean = slugDraft.trim();
    if (clean.length < 2) return toast.error("Informe ao menos 2 caracteres para o link.");
    setSaving(true);
    try {
      const res = await fetch(`/api/proposals/${initial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro ao atualizar endereço.");
      if (data.slug) {
        setSlug(data.slug);
        setSlugDraft(data.slug);
      }
      setEditingSlug(false);
      toast.success("Endereço da proposta atualizado!");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSimplify() {
    if (!content.trim() || simplifying) return;
    setSimplifying(true);
    const snapshot = content;
    try {
      const res = await fetch(`/api/proposals/${initial.id}/simplify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.content) {
        throw new Error(data.error ?? "Não foi possível traduzir o texto.");
      }
      setBeforeSimplifyContent(snapshot);
      setContent(data.content);
      setDirty(true);
      toast.success("Proposta traduzida pra linguagem simples! Valores e prazos mantidos.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSimplifying(false);
    }
  }

  function handleUndoSimplify() {
    if (beforeSimplifyContent === null) return;
    setContent(beforeSimplifyContent);
    setBeforeSimplifyContent(null);
    setDirty(true);
    toast.info("Texto original restaurado.");
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    toast.success("Markdown copiado para a área de transferência.");
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleCopyWhats() {
    await navigator.clipboard.writeText(whatsMessage);
    setCopiedWhats(true);
    toast.success("Mensagem para WhatsApp copiada!");
    setTimeout(() => setCopiedWhats(false), 2000);
  }

  async function handleDelete() {
    if (!confirm(`Excluir a proposta "${title}"? Essa ação não pode ser desfeita.`)) return;
    const res = await fetch(`/api/proposals/${initial.id}`, { method: "DELETE" });
    if (!res.ok) return toast.error("Não foi possível excluir.");
    toast.success("Proposta excluída.");
    router.push("/dashboard");
    router.refresh();
  }

  const c = initial.company;
  const brandColor =
    c?.brandColor && /^#[0-9a-fA-F]{6}$/.test(c.brandColor) ? c.brandColor : "#4f46e5";
  const contactLine = [c?.email, c?.phone, c?.website].filter(Boolean).join("  ·  ");

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-36 sm:px-6 lg:py-8 lg:pb-12">
      {/* Barra de progresso conectada (Gradiente de Meta + Continuidade + Miller) */}
      {status !== "generating" && (
        <FlowStepper
          step={status === "draft" ? 2 : 3}
          progressPct={status === "draft" ? 66 : 100}
          nudge={
            isApproved
              ? "Proposta aprovada!"
              : status === "draft"
                ? "Falta só 1 passo: envie no WhatsApp"
                : "Link enviado · acompanhe por aqui"
          }
          className="mb-5"
        />
      )}

      {/* Barra superior limpa (Hick + Pareto + Von Restorff + Occam + Semelhança) */}
      <div className="flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link href="/dashboard" className="inline-flex items-center gap-1 hover:text-foreground">
              <ArrowLeft className="size-3.5" /> Propostas enviadas
            </Link>
            <span>/</span>
            <StatusSelect
              proposalId={initial.id}
              status={status}
              onStatusChange={(next) => setStatus(next)}
            />
            {(initial.viewCount ?? 0) > 0 && (
              <span
                className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-700"
                title={
                  initial.lastViewedAt
                    ? `Cliente abriu em ${formatDate(initial.lastViewedAt, true)}`
                    : undefined
                }
              >
                <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />
                <Eye className="size-3" />
                Cliente abriu ({initial.viewCount}x
                {initial.lastViewedAt ? ` · ${formatDate(initial.lastViewedAt, true)}` : ""})
              </span>
            )}
            <span className="hidden sm:inline">· Atualizada em {formatDate(updatedAt, true)}</span>
            {saving ? (
              <span className="inline-flex items-center gap-1 font-medium text-brand">
                · <Loader2 className="size-3 animate-spin" /> Salvando...
              </span>
            ) : dirty ? (
              <span className="font-medium text-amber-600">· Alterações pendentes</span>
            ) : justSaved ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                · <Check className="size-3" /> Salvo
              </span>
            ) : null}
          </div>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            disabled={status === "generating"}
            className="h-auto border-transparent bg-transparent px-0 text-xl font-semibold tracking-tight shadow-none focus-visible:border-input focus-visible:bg-background focus-visible:px-2.5 sm:text-2xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(dirty || saving) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => saveChanges()}
              disabled={saving || status === "generating"}
              className="min-h-10 sm:min-h-9"
            >
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              Salvar
            </Button>
          )}

          {/* Único destaque sólido primário (Efeito Von Restorff + Pareto + Fitts) */}
          <Button
            type="button"
            size="sm"
            onClick={handleSendWhatsApp}
            disabled={!content || status === "generating"}
            className="min-h-10 bg-emerald-600 font-semibold text-white shadow-xs hover:bg-emerald-700 sm:min-h-9"
          >
            <MessageCircle />
            Enviar no WhatsApp
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyPublicLink}
            disabled={!content || status === "generating"}
            className="min-h-10 sm:min-h-9"
          >
            {copiedLink ? <Check className="text-emerald-600" /> : <Link2 />}
            Copiar link
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={!content || downloading || status === "generating"}
            className="min-h-10 sm:min-h-9"
          >
            {downloading ? <Loader2 className="animate-spin" /> : <Download />}
            Baixar PDF
          </Button>

          {/* Ações secundárias agrupadas (Dropdown no desktop, Bottom Sheet no mobile) */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileSheetOpen(true)}
            className="size-11 sm:hidden"
            aria-label="Mais opções"
          >
            <MoreHorizontal className="size-4" />
          </Button>
          <div className="hidden sm:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-9"
                  title="Mais opções"
                  aria-label="Mais opções"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild>
                  <Link href={publicPath} target="_blank">
                    <ExternalLink className="size-4" />
                    Ver como o cliente recebe
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={handleDuplicate}
                  disabled={duplicating || status === "generating"}
                >
                  {duplicating ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CopyPlus className="size-4" />
                  )}
                  Duplicar proposta
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={handleCopy}
                  disabled={!content || status === "generating"}
                >
                  {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                  Copiar texto (Markdown)
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={handleDelete}>
                  <Trash2 className="size-4" />
                  Excluir proposta
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Banner celebrativo de Pico-Fim quando o cliente aprova a proposta */}
      {isApproved && (
        <div className="animate-pop-in mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-50 via-emerald-50/70 to-white px-4 py-3.5 shadow-2xs sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              {initial.approvedAt ? <PartyPopper className="size-5" /> : <CheckCircle2 className="size-5" />}
            </span>
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Proposta aprovada{initial.approvedByName ? ` por ${initial.approvedByName}` : ""}!
              </p>
              <p className="text-xs text-emerald-800/90">
                {initial.approvedAt
                  ? `Assinada digitalmente em ${formatDate(initial.approvedAt, true)}`
                  : "Marcada como aprovada"}
                {totalBrl > 0 ? ` · Valor fechado: ${formatBrl(totalBrl)}` : ""}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="border-emerald-600/30 bg-white text-emerald-800 hover:bg-emerald-50"
          >
            {downloading ? <Loader2 className="animate-spin" /> : <Download />}
            Baixar PDF assinado
          </Button>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            {error}
          </span>
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/propostas/nova">Gerar novamente</Link>
          </Button>
        </div>
      )}

      {/* Alertas no mobile (no desktop fica fixo na coluna lateral direita) */}
      {status !== "generating" && content && (
        <div className="lg:hidden">
          <RiskRadarCard
            items={initial.riskRadar}
            brief={initial.brief}
            content={content}
            onInsertClause={(nextMd) => {
              setContent(nextMd);
              setDirty(true);
            }}
          />
        </div>
      )}

      {/* Grid principal: Proposta editável à esquerda + Painel de envio & alertas no desktop */}
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
        <div className="min-w-0">
          {/* Alternador de modos de revisão/edição */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-lg border bg-background p-1">
              <button
                type="button"
                onClick={() => setMode("sections")}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
                  mode === "sections" && "bg-accent text-foreground"
                )}
              >
                <LayoutList className="size-3.5" /> Editar direto
              </button>
              <button
                type="button"
                onClick={() => setMode("preview")}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
                  mode === "preview" && "bg-accent text-foreground"
                )}
              >
                <Eye className="size-3.5" /> Prévia PDF
              </button>
              <button
                type="button"
                onClick={() => setMode("edit")}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
                  mode === "edit" && "bg-accent text-foreground"
                )}
              >
                <PencilLine className="size-3.5" /> Texto completo
              </button>
              <button
                type="button"
                onClick={() => setMode("split")}
                className={cn(
                  "hidden min-h-9 items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground xl:inline-flex",
                  mode === "split" && "bg-accent text-foreground"
                )}
              >
                <Columns2 className="size-3.5" /> Lado a lado
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {status !== "generating" && content && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={simplifying}
                  onClick={handleSimplify}
                  className="min-h-9 border-brand/30 text-xs font-medium text-brand hover:bg-brand/10 hover:text-brand"
                >
                  {simplifying ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  {simplifying ? "Traduzindo…" : "Traduzir tecnicês → cliente leigo"}
                </Button>
              )}

              {beforeSimplifyContent !== null && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleUndoSimplify}
                  className="min-h-9 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Undo2 className="size-3.5" /> Desfazer
                </Button>
              )}

              {initial.watermark ? (
                <Link href="/dashboard/plano" className="hidden text-xs text-muted-foreground hover:text-brand xl:inline">
                  PDF com marca d&apos;água · <span className="font-medium text-brand">Tirar no Pro →</span>
                </Link>
              ) : (
                <span className="hidden text-xs font-medium text-emerald-700 xl:inline">
                  ✓ PDF sem marca d&apos;água
                </span>
              )}
            </div>
          </div>

          {/* Área de edição/prévia */}
          <div className={cn("mt-4 grid gap-6", mode === "split" && "xl:grid-cols-2")}>
            {mode === "sections" && (
              <SectionEditor
                proposalId={initial.id}
                content={content}
                disabled={status === "generating"}
                brandColor={brandColor}
                onChange={(nextMd) => {
                  setContent(nextMd);
                  setDirty(true);
                }}
              />
            )}

            {(mode === "edit" || mode === "split") && (
              <div className="flex flex-col rounded-xl border bg-background shadow-xs">
                <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
                  <span>Texto completo</span>
                  <span>{content.length.toLocaleString("pt-BR")} caracteres</span>
                </div>
                <Textarea
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    setDirty(true);
                  }}
                  disabled={status === "generating"}
                  placeholder="Edite aqui o texto da proposta..."
                  className="min-h-[640px] flex-1 resize-y rounded-none border-0 p-5 font-mono text-sm leading-relaxed shadow-none focus-visible:ring-0"
                />
              </div>
            )}

            {(mode === "preview" || mode === "split") && (
              <div className="relative overflow-hidden rounded-xl border bg-white shadow-sm">
                <div
                  className="flex items-center justify-between gap-4 border-b px-6 py-5 sm:px-10"
                  style={{ borderBottomColor: brandColor }}
                >
                  <div className="flex items-center gap-3">
                    {c?.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.logo} alt="" className="max-h-9 max-w-[120px] object-contain" />
                    ) : null}
                    <div>
                      <span className="block text-sm font-semibold text-slate-900">
                        {c?.name || "Proposta Comercial"}
                      </span>
                      {c?.name && (
                        <span
                          className="block text-[10px] font-medium uppercase tracking-wider"
                          style={{ color: brandColor }}
                        >
                          Proposta Comercial
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    {c?.cnpj && <p className="font-medium text-slate-700">CNPJ: {c.cnpj}</p>}
                    {c?.address && <p>{c.address}</p>}
                  </div>
                </div>

                <div className="px-5 py-7 sm:px-10 sm:py-9">
                  <div
                    className="mb-4 h-1 w-11 rounded-full"
                    style={{ backgroundColor: brandColor }}
                  />
                  {content ? (
                    <Markdown
                      content={content}
                      streaming={status === "generating"}
                      brandColor={brandColor}
                    />
                  ) : (
                    <p className="py-12 text-center text-sm text-muted-foreground">
                      {status === "generating" ? "Escrevendo proposta…" : "Nenhum conteúdo disponível."}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t bg-slate-50/60 px-6 py-4 text-xs text-slate-500 sm:px-10">
                  <span>
                    {contactLine || c?.name || ""}
                    {initial.watermark ? " · Gerado via Propoz • usepropoz.com.br" : ""}
                  </span>
                  <span>PDF A4</span>
                </div>
              </div>
            )}
          </div>

          {/* Recado pessoal e Card WhatsApp no mobile/tablet */}
          {content && status !== "generating" && (
            <div className="mt-6 space-y-4 lg:hidden">
              <IntroMediaRecorder
                proposalId={initial.id}
                clientName={initial.clientName}
                initialMedia={initial.introMedia}
              />

              <section className="rounded-xl border bg-background p-4 shadow-xs sm:p-6">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                    <MessageCircle className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">Enviar para o cliente</h3>
                    <p className="text-xs text-muted-foreground">
                      Já vai com o link da proposta e o botão pro cliente aprovar no celular.
                    </p>
                  </div>
                </div>

                <Textarea
                  value={whatsMessage}
                  onChange={(e) => {
                    setWhatsMessage(e.target.value);
                    setWhatsEdited(true);
                  }}
                  rows={3}
                  className="bg-muted/20 leading-relaxed"
                />

                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" className="min-h-11" onClick={handleCopyWhats}>
                    {copiedWhats ? <Check className="text-emerald-600" /> : <Copy />}
                    Copiar texto
                  </Button>
                  <Button
                    type="button"
                    className="min-h-11 bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={handleSendWhatsApp}
                  >
                    <MessageCircle /> Enviar no WhatsApp
                  </Button>
                </div>
              </div>
              </section>
            </div>
          )}
        </div>

        {/* Painel lateral fixo no Desktop (Alertas + Envio WhatsApp) */}
        {status !== "generating" && content && (
          <aside className="hidden space-y-5 lg:sticky lg:top-6 lg:block">
            <div className="rounded-xl border bg-background p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Enviar para o cliente</h3>
                {totalBrl > 0 && (
                  <span className="font-mono text-sm font-bold text-brand">
                    {formatBrl(totalBrl)}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Inclui página interativa e botão pro cliente aprovar no celular em 1 clique.
              </p>

              <div className="mt-3.5 space-y-2">
                <Button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="h-11 w-full bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle /> Enviar no WhatsApp
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyPublicLink}
                    className="h-9"
                  >
                    {copiedLink ? <Check /> : <Link2 />}
                    Copiar link
                  </Button>
                  <Button type="button" variant="outline" size="sm" asChild className="h-9">
                    <Link href={publicPath} target="_blank">
                      <ExternalLink /> Ver link
                    </Link>
                  </Button>
                </div>
              </div>

              {/* URL limpa com a marca */}
              <div className="mt-3 rounded-lg border bg-muted/30 px-2.5 py-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-foreground">{publicPath}</span>
                  {initial.brandSlug && (
                    <button
                      type="button"
                      onClick={() => {
                        setSlugDraft(slug);
                        setEditingSlug((v) => !v);
                      }}
                      className="shrink-0 font-medium text-brand hover:underline"
                    >
                      {editingSlug ? "Fechar" : "Editar link"}
                    </button>
                  )}
                </div>
                {editingSlug && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <Input
                      value={slugDraft}
                      onChange={(e) =>
                        setSlugDraft(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]+/g, "-")
                            .replace(/--+/g, "-")
                            .slice(0, 48)
                        )
                      }
                      placeholder="identidade-visual"
                      className="h-8 bg-background font-mono text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="brand"
                      onClick={handleSaveSlug}
                      disabled={saving}
                      className="h-8 px-2.5 text-xs"
                    >
                      OK
                    </Button>
                  </div>
                )}
              </div>

              <div className="mt-3.5 border-t pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Mensagem pronta:
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyWhats}
                    className="text-[11px] font-medium text-brand hover:underline"
                  >
                    {copiedWhats ? "Copiada!" : "Copiar texto"}
                  </button>
                </div>
                <Textarea
                  value={whatsMessage}
                  onChange={(e) => {
                    setWhatsMessage(e.target.value);
                    setWhatsEdited(true);
                  }}
                  rows={3}
                  className="mt-1.5 min-h-20 bg-muted/20 text-xs leading-relaxed"
                />
              </div>
            </div>

            <IntroMediaRecorder
              proposalId={initial.id}
              clientName={initial.clientName}
              initialMedia={initial.introMedia}
            />

            <RiskRadarCard
              compact
              items={initial.riskRadar}
              brief={initial.brief}
              content={content}
              onInsertClause={(nextMd) => {
                setContent(nextMd);
                setDirty(true);
              }}
            />
          </aside>
        )}
      </div>

      {/* Barra fixa inferior no celular (alcançável pelo polegar, acima da MobileBottomNav) */}
      {status !== "generating" && content && (
        <div className="fixed inset-x-0 bottom-14 z-30 flex items-center gap-2 border-t bg-background/95 px-4 py-2.5 shadow-lg backdrop-blur lg:hidden">
          <Button
            type="button"
            variant="outline"
            onClick={handleCopyPublicLink}
            className="h-11 flex-1 border-brand/40 text-brand"
          >
            {copiedLink ? <Check /> : <Link2 />}
            Copiar link
          </Button>
          <Button
            type="button"
            onClick={handleSendWhatsApp}
            className="h-11 flex-[1.4] bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
          >
            <MessageCircle />
            Enviar no WhatsApp
          </Button>
        </div>
      )}
      {/* Bottom Sheet de ações secundárias no mobile */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/50 backdrop-blur-xs sm:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções da proposta"
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-2xl border-t bg-background p-4 shadow-2xl"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)" }}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted" />
            <div className="space-y-1">
              <Link
                href={publicPath}
                target="_blank"
                onClick={() => setMobileSheetOpen(false)}
                className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-muted"
              >
                <ExternalLink className="size-4 text-brand" /> Ver como o cliente recebe
              </Link>
              <button
                type="button"
                disabled={duplicating || status === "generating"}
                onClick={() => {
                  setMobileSheetOpen(false);
                  void handleDuplicate();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                <CopyPlus className="size-4 text-muted-foreground" /> Duplicar proposta
              </button>
              <button
                type="button"
                disabled={!content || status === "generating"}
                onClick={() => {
                  setMobileSheetOpen(false);
                  void handleCopy();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                <Copy className="size-4 text-muted-foreground" /> Copiar texto (Markdown)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileSheetOpen(false);
                  void handleDelete();
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" /> Excluir proposta
              </button>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setMobileSheetOpen(false)}
              className="mt-3 min-h-12 w-full"
            >
              Fechar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
