"use client";

import { useState } from "react";
import { CreditCard, ExternalLink, Loader2, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createEventId, trackMetaEvent } from "@/lib/tracking";
import { cn } from "@/lib/utils";

export function CheckoutButton({ className }: { className?: string }) {
  const [loading, setLoading] = useState<"subscription" | "pix" | null>(null);

  async function subscribe(paymentMethod: "subscription" | "pix") {
    setLoading(paymentMethod);
    const metaEventId = createEventId("checkout");
    trackMetaEvent({
      eventName: "InitiateCheckout",
      eventId: metaEventId,
      customData: {
        value: 39,
        currency: "BRL",
        content_name: "Propoz Pro",
        payment_method: paymentMethod,
      },
      sendCapi: false,
    });

    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod, metaEventId }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? "Erro ao iniciar checkout.");
      window.location.href = data.url;
    } catch (err) {
      toast.error((err as Error).message);
      setLoading(null);
    }
  }

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <Button
        variant="brand"
        size="lg"
        className="h-12 w-full sm:h-11"
        onClick={() => subscribe("pix")}
        disabled={!!loading}
      >
        {loading === "pix" ? <Loader2 className="animate-spin" /> : <QrCode />}
        {loading === "pix"
          ? "Abrindo checkout seguro…"
          : "Pagar com Pix (30 dias) — R$ 39"}
      </Button>
      <Button
        variant="outline"
        size="lg"
        className="h-12 w-full sm:h-11"
        onClick={() => subscribe("subscription")}
        disabled={!!loading}
      >
        {loading === "subscription" ? <Loader2 className="animate-spin" /> : <CreditCard />}
        {loading === "subscription"
          ? "Abrindo checkout seguro…"
          : "Assinar no Cartão — R$ 39/mês"}
      </Button>
      <p className="pt-1 text-center text-[11px] leading-relaxed text-muted-foreground">
        Pix: avulso por 30 dias (sem renovação automática). Cartão: mensal, sem fidelidade,
        cancelável a qualquer momento no Stripe.
      </p>
    </div>
  );
}

export function PortalButton() {
  const [loading, setLoading] = useState(false);

  async function openPortal() {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? "Erro ao abrir portal.");
      window.location.href = data.url;
    } catch (err) {
      toast.error((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <Button variant="outline" size="lg" className="w-full" onClick={openPortal} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : <ExternalLink />}
      Gerenciar assinatura no Stripe
    </Button>
  );
}
