"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileSignature,
  Link2,
  MessageCircle,
  Send,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBrl } from "@/lib/proposal-charts";
import { cn } from "@/lib/utils";

const SAMPLES = [
  {
    id: "cafeteria",
    label: "Identidade Visual + Site",
    client: "Camila · Cafeteria Origem",
    slug: "studio-exemplo/cafeteria-origem",
    whatsapp:
      "Oi! Tô abrindo uma cafeteria artesanal mês que vem e preciso de logotipo, cardápio digital e um site simples pro pessoal me achar no Google. Consegue me mandar um orçamento?",
    items: [
      { id: "logo", label: "Identidade visual completa", defaultPrice: 1400 },
      { id: "cardapio", label: "Cardápio digital QR Code", defaultPrice: 800 },
      { id: "site", label: "Site responsivo com WhatsApp", defaultPrice: 1600 },
    ],
  },
  {
    id: "social",
    label: "Gestão de Redes Sociais",
    client: "Clínica Bella Pele",
    slug: "studio-exemplo/gestao-instagram",
    whatsapp:
      "Oi! Precisamos de ajuda com o Instagram da clínica: posts semanais, edição de reels e organização de calendário para atrair mais agendamentos pelo WhatsApp. Como funciona seu pacote mensal?",
    items: [
      { id: "planejamento", label: "Planejamento & calendário mensal", defaultPrice: 500 },
      { id: "posts", label: "Design de 12 posts estratégicos", defaultPrice: 700 },
      { id: "reels", label: "Edição de 4 reels curtos", defaultPrice: 600 },
    ],
  },
] as const;

const STEPS = [
  { id: 0, label: "Mensagem", icon: MessageCircle },
  { id: 1, label: "Proposta", icon: Sparkles },
  { id: 2, label: "Link no celular", icon: Smartphone },
  { id: 3, label: "Visualizada", icon: Eye },
  { id: 4, label: "Aprovada", icon: CheckCircle2 },
] as const;

export function InteractiveJourney() {
  const [step, setStep] = useState(0);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [prices, setPrices] = useState<Record<string, number>>(() => ({
    logo: 1400,
    cardapio: 800,
    site: 1600,
    planejamento: 500,
    posts: 700,
    reels: 600,
  }));
  const [approvedSim, setApprovedSim] = useState(false);

  const sample = SAMPLES[sampleIdx];
  const total = sample.items.reduce((sum, item) => sum + (prices[item.id] ?? item.defaultPrice), 0);

  function goStep(next: number) {
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
  }

  return (
    <div className="relative mx-auto mt-12 max-w-5xl sm:mt-14">
      <div className="overflow-hidden rounded-2xl border bg-background shadow-xl shadow-slate-900/5">
        {/* Topo estilo janela limpa */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-red-400/70" />
            <span className="size-2.5 rounded-full bg-amber-400/70" />
            <span className="size-2.5 rounded-full bg-emerald-400/70" />
            <span className="ml-2 truncate font-mono text-[11px] text-muted-foreground sm:text-xs">
              usepropoz.com.br/{step >= 2 ? sample.slug : "dashboard/propostas/nova"}
            </span>
          </div>
          <span className="rounded-full border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            Demonstração interativa · dados fictícios
          </span>
        </div>

        {/* Barra das 5 etapas */}
        <div className="border-b bg-background px-2 py-2 sm:px-4">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-5 sm:gap-2 sm:overflow-visible">
            {STEPS.map((s) => {
              const active = step === s.id;
              const done = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goStep(s.id)}
                  className={cn(
                    "inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                    active && "bg-brand text-white shadow-xs",
                    done && !active && "bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15",
                    !active && !done && "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <s.icon className="size-3.5 shrink-0" />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Conteúdo da etapa */}
        <div className="p-4 sm:p-7">
          {step === 0 && (
            <div className="grid gap-5 md:grid-cols-[1.2fr_0.8fr] md:items-center">
              <div>
                <div className="mb-3 flex flex-wrap gap-2">
                  {SAMPLES.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSampleIdx(idx);
                        setApprovedSim(false);
                      }}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        sampleIdx === idx
                          ? "border-brand bg-brand/10 text-brand"
                          : "bg-muted/40 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border bg-emerald-50/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                    <MessageCircle className="size-3.5" />
                    Mensagem recebida de {sample.client}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800">
                    &ldquo;{sample.whatsapp}&rdquo;
                  </p>
                </div>
              </div>

              <div className="rounded-xl border bg-muted/30 p-5 text-sm">
                <p className="font-semibold">1. Você só cola a mensagem</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Também dá para subir o áudio do WhatsApp ou gravar um resumo falando. A Propoz
                  organiza o escopo e aplica os preços fixos que você já cadastrou.
                </p>
                <Button
                  type="button"
                  variant="brand"
                  size="sm"
                  className="mt-4 w-full min-h-10"
                  onClick={() => goStep(1)}
                >
                  Ver proposta gerada <ArrowRight />
                </Button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-5 md:grid-cols-[1.25fr_0.75fr] md:items-start">
              <div className="rounded-xl border bg-background p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 border-b pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                      Rascunho editável
                    </p>
                    <h3 className="text-base font-semibold">{sample.label} — {sample.client}</h3>
                  </div>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    Edite os valores
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {sample.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-foreground">{item.label}</span>
                      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span>R$</span>
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={prices[item.id] ?? item.defaultPrice}
                          onChange={(e) =>
                            setPrices((prev) => ({
                              ...prev,
                              [item.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          aria-label={`Valor de ${item.label}`}
                          className="h-9 w-24 rounded-md border bg-background px-2 text-right font-mono text-sm font-semibold text-foreground outline-none focus:border-brand"
                        />
                      </label>
                    </div>
                  ))}

                  <div className="flex items-center justify-between rounded-lg border border-brand/25 bg-brand/5 px-3 py-2.5 text-sm font-semibold">
                    <span>Total estimado da proposta</span>
                    <span className="font-mono text-base text-brand">{formatBrl(total)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border bg-muted/30 p-5 text-sm">
                <p className="font-semibold">2. Ajuste antes de enviar</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Altere os números ao lado para testar: o total recalcula na hora. Você também pode
                  editar textos, prazos, simplificar termos técnicos e gravar um recado curto.
                </p>
                <Button
                  type="button"
                  variant="brand"
                  size="sm"
                  className="mt-4 w-full min-h-10"
                  onClick={() => goStep(2)}
                >
                  Ver como o cliente abre <ArrowRight />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-6 md:grid-cols-[0.9fr_1.1fr] md:items-center">
              {/* Mockup de celular fiel */}
              <div className="mx-auto w-full max-w-[290px] rounded-[28px] border-4 border-slate-900 bg-slate-50 p-3 shadow-lg">
                <div className="mx-auto mb-2.5 h-1.5 w-14 rounded-full bg-slate-300" />
                <div className="rounded-xl border bg-white p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-[11px] font-semibold text-slate-900">Studio Exemplo</span>
                    <span className="rounded bg-brand/10 px-1.5 py-0.5 text-[10px] font-medium text-brand">
                      Link limpo
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-slate-900">{sample.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Para: {sample.client}</p>
                  <div className="mt-3 grid grid-cols-3 gap-1.5 text-[10px]">
                    <div className="rounded-lg border p-1.5 text-center">
                      <span className="block font-medium">Básica</span>
                      <span className="font-mono text-slate-500">{formatBrl(Math.round(total * 0.72))}</span>
                    </div>
                    <div className="rounded-lg border border-brand bg-brand/5 p-1.5 text-center">
                      <span className="block font-semibold text-brand">Ideal</span>
                      <span className="font-mono font-semibold text-slate-900">{formatBrl(total)}</span>
                    </div>
                    <div className="rounded-lg border p-1.5 text-center">
                      <span className="block font-medium">Completa</span>
                      <span className="font-mono text-slate-500">{formatBrl(Math.round(total * 1.35))}</span>
                    </div>
                  </div>
                  <div className="mt-3 rounded-lg bg-brand py-2 text-center text-[11px] font-semibold text-white">
                    Aprovar proposta
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <p className="inline-flex items-center gap-1.5 rounded-md bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
                  <Link2 className="size-3.5" /> usepropoz.com.br/{sample.slug}
                </p>
                <h3 className="text-xl font-semibold">3. Link profissional pensado para celular</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Em vez de mandar um anexo pesado que o cliente precisa baixar, você envia um link
                  com o endereço da sua marca e a mensagem pronta para o WhatsApp. Também pode
                  exportar em PDF quando precisar.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    variant="brand"
                    size="sm"
                    className="min-h-10"
                    onClick={() => goStep(3)}
                  >
                    Ver aviso de visualização <ArrowRight />
                  </Button>
                  <Button asChild variant="outline" size="sm" className="min-h-10">
                    <Link href="/demo">Abrir proposta completa</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-5 md:grid-cols-[1.15fr_0.85fr] md:items-center">
              <div className="space-y-2.5 rounded-xl border bg-muted/20 p-4 sm:p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  Simulação ilustrativa no painel Propoz
                </p>
                <div className="flex items-center justify-between gap-3 rounded-xl border bg-background p-3.5 shadow-2xs">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{sample.label}</p>
                    <p className="truncate text-xs text-muted-foreground">{sample.client}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-700">
                    <span className="size-1.5 rounded-full bg-sky-500" />
                    <Eye className="size-3.5" /> Visualizada · 1x
                  </span>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-dashed bg-background px-3.5 py-2.5 text-xs text-muted-foreground">
                  <Send className="size-3.5 text-brand" />
                  <span>Linha do tempo: Enviada → Cliente abriu o link no celular</span>
                </div>
              </div>

              <div className="rounded-xl border bg-muted/30 p-5 text-sm">
                <p className="font-semibold">4. Fim do silêncio após enviar o link</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Sempre que o cliente abre o link (fora você logado), o painel registra a
                  visualização com data e hora para você acompanhar na hora certa.
                </p>
                <Button
                  type="button"
                  variant="brand"
                  size="sm"
                  className="mt-4 w-full min-h-10"
                  onClick={() => goStep(4)}
                >
                  Simular aprovação do cliente <ArrowRight />
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="grid gap-5 md:grid-cols-[1.15fr_0.85fr] md:items-center">
              <div
                className={cn(
                  "rounded-xl border p-5 transition-colors",
                  approvedSim
                    ? "border-emerald-500/35 bg-emerald-50/70"
                    : "border-dashed bg-muted/20"
                )}
              >
                {approvedSim ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                        <CheckCircle2 className="size-5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-emerald-950">
                          Proposta aprovada (simulação)
                        </p>
                        <p className="text-xs text-emerald-800">
                          {sample.client} · Valor: {formatBrl(total)}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-emerald-900/90">
                      Na versão real, o cliente informa nome, CPF/CNPJ e assina na tela. O status
                      muda automaticamente para <strong>Aprovada</strong> no seu painel e o PDF passa
                      a incluir o certificado de aceite.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-3">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <FileSignature className="size-4 text-brand" />
                      Pronto para testar o aceite?
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Clique abaixo para simular a aprovação desta proposta fictícia — sem coletar
                      nenhum dado pessoal.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setApprovedSim(true)}
                      className="min-h-10 bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="size-4" /> Simular aprovação
                    </Button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border bg-muted/30 p-5 text-sm">
                <p className="font-semibold">5. Gostou da experiência?</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Crie sua conta grátis para gerar até 3 propostas por mês — sem cartão de crédito.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Button asChild variant="brand" size="sm" className="min-h-10 w-full">
                    <Link href="/cadastro">
                      Criar minha proposta grátis <ArrowRight />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="min-h-10 w-full">
                    <Link href="/demo">Ver uma proposta funcionando</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Navegação inferior */}
          <div className="mt-5 flex items-center justify-between border-t pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={step === 0}
              onClick={() => goStep(step - 1)}
              className="min-h-9"
            >
              <ArrowLeft className="size-3.5" /> Anterior
            </Button>
            <span className="text-xs text-muted-foreground">
              Etapa {step + 1} de {STEPS.length}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={step === STEPS.length - 1}
              onClick={() => goStep(step + 1)}
              className="min-h-9"
            >
              Próxima etapa <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
