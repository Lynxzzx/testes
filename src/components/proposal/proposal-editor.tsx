"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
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
  PencilLine,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { StatusSelect, type ProposalStatus } from "@/components/dashboard/status-badge";
import { Markdown } from "@/components/markdown";
import { RiskRadarCard } from "@/components/proposal/risk-radar-card";
import { SectionEditor } from "@/components/proposal/section-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { RiskRadarItem } from "@/lib/ai/prompts";
import { extractProposalTotalBrl, formatBrl } from "@/lib/proposal-charts";
import { cn, formatDate } from "@/lib/utils";

type ProposalData = {
  id: string;
  title: string;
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
  id: string;
  clientName?: string;
  title: string;
  origin?: string;
}): string {
  const greeting = opts.clientName?.trim()
    ? `Oi, ${opts.clientName.trim()}!`
    : "Oi!";
  const link = opts.origin ? `${opts.origin}/p/${opts.id}` : `/p/${opts.id}`;
  return `${greeting} Montei sua proposta certinha aqui, dá uma olhada: ${link}`;
}

export function ProposalEditor({ initial }: { initial: ProposalData }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title);
  const [content, setContent] = useState(initial.content);
  const [status, setStatus] = useState<ProposalStatus>(initial.status);
  const [error, setError] = useState(initial.error);
  const [updatedAt, setUpdatedAt] = useState(initial.updatedAt);

  const [mode, setMode] = useState<ViewMode>("sections");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWhats, setCopiedWhats] = useState(false);

  const totalBrl = useMemo(() => extractProposalTotalBrl(content), [content]);
  const [whatsMessage, setWhatsMessage] = useState(() =>
    buildDefaultWhatsappMessage({
      id: initial.id,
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
          id: initial.id,
          clientName: initial.clientName,
          title,
          origin,
        })
      );
    }
  }, [title, initial.id, initial.clientName, whatsEdited]);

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

  async function saveChanges(
    nextStatus?: "draft" | "sent" | "approved" | "rejected",
    silent = false
  ): Promise<boolean> {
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
  }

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
    const url = `${window.location.origin}/p/${initial.id}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    toast.success("Link copiado! Agora é só colar para o cliente.");
    setTimeout(() => setCopiedLink(false), 2500);
  }

  async function handleSendWhatsApp() {
    if (dirty || status === "draft") {
      await saveChanges(status === "draft" ? "sent" : undefined, true);
    }
    const origin = window.location.origin;
    const msg = whatsEdited
      ? whatsMessage
      : buildDefaultWhatsappMessage({
          id: initial.id,
          clientName: initial.clientName,
          title,
          origin,
        });
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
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
      {/* Barra superior */}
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
                className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-700"
                title={
                  initial.lastViewedAt
                    ? `Cliente abriu em ${formatDate(initial.lastViewedAt, true)}`
                    : undefined
                }
              >
                <Eye className="size-3" />
                Cliente abriu ({initial.viewCount}x
                {initial.lastViewedAt ? ` · ${formatDate(initial.lastViewedAt, true)}` : ""})
              </span>
            )}
            <span className="hidden sm:inline">· Atualizada em {formatDate(updatedAt, true)}</span>
            {dirty && <span className="font-medium text-amber-600">· Falta salvar</span>}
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => saveChanges()}
            disabled={!dirty || saving || status === "generating"}
            className="min-h-10 sm:min-h-9"
          >
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            Salvar
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyPublicLink}
            disabled={!content || status === "generating"}
            className="min-h-10 border-brand/40 text-brand hover:bg-brand/10 hover:text-brand sm:min-h-9"
          >
            {copiedLink ? <Check /> : <Link2 />}
            Copiar link
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleSendWhatsApp}
            disabled={!content || status === "generating"}
            className="min-h-10 bg-emerald-600 text-white hover:bg-emerald-700 sm:min-h-9"
          >
            <MessageCircle />
            Enviar no WhatsApp
          </Button>

          <Button
            type="button"
            variant="brand"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={!content || downloading || status === "generating"}
            className="min-h-10 sm:min-h-9"
          >
            {downloading ? <Loader2 className="animate-spin" /> : <Download />}
            Baixar PDF
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            asChild
            title="Ver como o cliente recebe no celular"
          >
            <Link href={`/p/${initial.id}`} target="_blank">
              <ExternalLink className="size-4" />
            </Link>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground hover:text-foreground"
            onClick={handleDuplicate}
            disabled={duplicating || status === "generating"}
            title="Duplicar proposta"
          >
            {duplicating ? <Loader2 className="size-4 animate-spin" /> : <CopyPlus className="size-4" />}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground hover:text-foreground"
            onClick={handleCopy}
            disabled={!content || status === "generating"}
            title="Copiar texto"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground hover:text-destructive"
            onClick={handleDelete}
            title="Excluir proposta"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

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

            {initial.watermark ? (
              <Link href="/dashboard/plano" className="text-xs text-muted-foreground hover:text-brand">
                PDF com marca d&apos;água · <span className="font-medium text-brand">Tirar no Pro →</span>
              </Link>
            ) : (
              <span className="text-xs font-medium text-emerald-700">
                ✓ PDF sem marca d&apos;água
              </span>
            )}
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

          {/* Card WhatsApp no mobile/tablet */}
          {content && status !== "generating" && (
            <section className="mt-6 rounded-xl border bg-background p-4 shadow-xs sm:p-6 lg:hidden">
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
                    <Link href={`/p/${initial.id}`} target="_blank">
                      <ExternalLink /> Ver link
                    </Link>
                  </Button>
                </div>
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
    </div>
  );
}
