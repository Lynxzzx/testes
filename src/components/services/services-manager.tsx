"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check, Loader2, Plus, Sparkles, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBrl, parseFlexiblePriceInput } from "@/lib/proposal-charts";
import { cn } from "@/lib/utils";

export type UserService = {
  name: string;
  price: number;
  unit: "projeto" | "mensal" | "hora";
  description: string;
};

const QUICK_SUGGESTIONS: UserService[] = [
  {
    name: "Identidade Visual Completa",
    price: 1800,
    unit: "projeto",
    description: "Logotipo, paleta de cores, tipografia e manual da marca.",
  },
  {
    name: "Gestão de Redes Sociais",
    price: 1500,
    unit: "mensal",
    description: "Calendário editorial, design de posts e acompanhamento mensal.",
  },
  {
    name: "Site Institucional / Landing Page",
    price: 2800,
    unit: "projeto",
    description: "Design responsivo, integração com WhatsApp e SEO básico.",
  },
  {
    name: "Gestão de Tráfego Pago",
    price: 1200,
    unit: "mensal",
    description: "Configuração e otimização semanal de Meta Ads / Google Ads.",
  },
];

const UNIT_LABELS: Record<UserService["unit"], string> = {
  projeto: "Valor fechado",
  mensal: "Por mês",
  hora: "Por hora",
};

export function ServicesManager({ initialServices }: { initialServices: UserService[] }) {
  const router = useRouter();
  const [services, setServices] = useState<UserService[]>(initialServices);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState<UserService["unit"]>("projeto");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function persist(nextList: UserService[], successMsg: string) {
    const prev = services;
    // Atualização otimista (Limiar de Doherty)
    setServices(nextList);
    setSaving(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ services: nextList }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro ao salvar serviços");
      setJustSaved(true);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setJustSaved(false), 2200);
      toast.success(successMsg);
      router.refresh();
    } catch (err) {
      setServices(prev);
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = parseFlexiblePriceInput(price);
    if (name.trim().length < 2) return toast.error("Dê um nome para o serviço.");
    if (numericPrice === null || !Number.isFinite(numericPrice) || numericPrice < 0) {
      return toast.error("Informe um valor válido em reais (ex.: 1.800 ou 1,8 mil).");
    }

    const next: UserService[] = [
      ...services,
      {
        name: name.trim(),
        price: numericPrice,
        unit,
        description: description.trim(),
      },
    ];
    await persist(next, "Serviço salvo! A IA já vai usar esse valor.");
    setName("");
    setPrice("");
    setDescription("");
  }

  async function handleAddPreset(preset: UserService) {
    if (services.some((s) => s.name.toLowerCase() === preset.name.toLowerCase())) {
      return toast.info("Esse serviço já está na sua lista.");
    }
    await persist([...services, preset], `"${preset.name}" adicionado!`);
  }

  async function handleDelete(idx: number) {
    const next = services.filter((_, i) => i !== idx);
    await persist(next, "Serviço removido.");
  }

  async function handleUpdateField(idx: number, patch: Partial<UserService>) {
    const next = services.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    setServices(next);
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Formulário rápido de adição */}
      <section className="rounded-2xl border bg-background p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Adicionar serviço ou preço padrão</h2>
            <p className="text-sm text-muted-foreground">
              Quando o pedido do cliente bater com um item daqui, a IA usa o seu valor real.
            </p>
          </div>
          {services.length > 0 && (
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/propostas/nova">
                Montar proposta agora <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          )}
        </div>

        {/* Sugestões rápidas em 1 clique */}
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_SUGGESTIONS.map((preset) => {
            const exists = services.some((s) => s.name.toLowerCase() === preset.name.toLowerCase());
            return (
              <button
                key={preset.name}
                type="button"
                disabled={saving || exists}
                onClick={() => handleAddPreset(preset)}
                className={cn(
                  "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  exists
                    ? "border-brand/30 bg-brand/5 text-brand opacity-70"
                    : "bg-muted/40 text-foreground hover:border-brand/40 hover:bg-brand/10"
                )}
              >
                <Plus className="size-3.5 text-brand" />
                {preset.name} · {formatBrl(preset.price)}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAdd} className="mt-5 grid gap-3 border-t pt-5 sm:grid-cols-[1.4fr_150px_140px]">
          <div className="space-y-1.5">
            <Label htmlFor="svc-name">Nome do serviço *</Label>
            <Input
              id="svc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Identidade Visual, Site, Gestão..."
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="svc-price">Valor (R$) *</Label>
            <Input
              id="svc-price"
              type="text"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Ex.: 1.800 ou 1,8 mil"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="svc-unit">Cobrança</Label>
            <select
              id="svc-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as UserService["unit"])}
              className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 sm:h-10 md:text-sm"
            >
              <option value="projeto">Valor fechado</option>
              <option value="mensal">Mensal (/mês)</option>
              <option value="hora">Por hora (/h)</option>
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="svc-desc">O que inclui (opcional)</Label>
            <Input
              id="svc-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Até 2 rodadas de ajuste e entrega em 10 dias"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="brand" className="h-11 w-full sm:h-10" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : <Plus />}
              Adicionar
            </Button>
          </div>
        </form>
      </section>

      {/* Lista de serviços cadastrados */}
      <section className="rounded-2xl border bg-background p-4 shadow-xs sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Tag className="size-4 text-brand" />
            Seus valores salvos ({services.length})
          </h2>
          {services.length > 0 && (
            <div className="flex items-center gap-2.5">
              {justSaved && !saving && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <Check className="size-3.5" /> Salvo
                </span>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => persist(services, "Valores atualizados!")}
              >
                {saving && <Loader2 className="animate-spin" />}
                Salvar alterações
              </Button>
            </div>
          )}
        </div>

        {services.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed bg-muted/20 px-4 py-10 text-center">
            <Sparkles className="mx-auto size-6 text-brand" />
            <p className="mt-2 text-sm font-medium">Nenhum valor fixo cadastrado ainda</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adicione acima ou clique em uma sugestão pronta. Se preferir, pode deixar em branco e a IA sugere valores de mercado.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {services.map((svc, idx) => (
              <div
                key={idx}
                className="grid gap-3 rounded-xl border bg-muted/20 p-3.5 sm:grid-cols-[1.4fr_140px_140px_44px] sm:items-center"
              >
                <div className="space-y-1.5">
                  <Input
                    value={svc.name}
                    onChange={(e) => handleUpdateField(idx, { name: e.target.value })}
                    className="bg-background font-medium"
                    aria-label="Nome do serviço"
                  />
                  <Input
                    value={svc.description}
                    onChange={(e) => handleUpdateField(idx, { description: e.target.value })}
                    placeholder="Detalhes do que está incluso (opcional)"
                    className="bg-background text-muted-foreground"
                    aria-label="Descrição do serviço"
                  />
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    R$
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="10"
                    value={svc.price}
                    onChange={(e) =>
                      handleUpdateField(idx, { price: Number.parseFloat(e.target.value) || 0 })
                    }
                    className="bg-background pl-9 font-mono font-semibold"
                    aria-label="Valor em reais"
                  />
                </div>
                <select
                  value={svc.unit}
                  onChange={(e) =>
                    handleUpdateField(idx, { unit: e.target.value as UserService["unit"] })
                  }
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none sm:h-10 md:text-sm"
                  aria-label="Tipo de cobrança"
                >
                  {Object.entries(UNIT_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={saving}
                  onClick={() => handleDelete(idx)}
                  className="size-11 text-muted-foreground hover:text-destructive sm:size-10"
                  title="Remover serviço"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
