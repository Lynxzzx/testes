export type PurchaseType =
  | "first_subscription"
  | "resubscription"
  | "subscription_renewal"
  | "one_time_pix"
  | "one_time_pix_renewal";

export type CheckoutSessionLike = {
  id: string;
  mode?: string | null;
  payment_status?: string | null;
  amount_total?: number | null;
  currency?: string | null;
  client_reference_id?: string | null;
  metadata?: Record<string, string | undefined> | null;
};

export type InvoiceLike = {
  id: string;
  status?: string | null;
  amount_paid?: number | null;
  currency?: string | null;
  billing_reason?: string | null;
};

export type ValidatedCheckoutResult =
  | {
      valid: true;
      ownerId: string;
      mode: "subscription" | "payment";
      amount: number;
      currency: string;
      eventId: string;
      eventKey: string;
    }
  | { valid: false; reason: string };

/**
 * Valida rigorosamente uma sessão de checkout do Stripe antes de registrar
 * qualquer compra ou disparar evento Purchase.
 *
 * Regras:
 * - Nunca aceita status apenas "active"/"trialing" sem pagamento efetivo.
 * - Exige `payment_status === "paid"` e `amount_total > 0`.
 * - Quando `expectedUserId` é informado, garante que a sessão pertence ao usuário autenticado.
 */
export function validatePaidCheckoutSession(
  session: CheckoutSessionLike | null | undefined,
  expectedUserId?: string
): ValidatedCheckoutResult {
  if (!session || !session.id) {
    return { valid: false, reason: "missing_session" };
  }

  const mode = session.mode === "subscription" ? "subscription" : session.mode === "payment" ? "payment" : null;
  if (!mode) {
    return { valid: false, reason: "unsupported_mode" };
  }

  if (session.payment_status !== "paid") {
    return { valid: false, reason: "payment_not_confirmed" };
  }

  const amountTotal = typeof session.amount_total === "number" ? session.amount_total : 0;
  if (!Number.isFinite(amountTotal) || amountTotal <= 0) {
    return { valid: false, reason: "zero_or_invalid_amount" };
  }

  const ownerId = (session.metadata?.userId || session.client_reference_id || "").trim();
  if (!ownerId) {
    return { valid: false, reason: "missing_owner" };
  }
  if (expectedUserId && ownerId !== expectedUserId) {
    return { valid: false, reason: "owner_mismatch" };
  }

  return {
    valid: true,
    ownerId,
    mode,
    amount: Math.round(amountTotal) / 100,
    currency: (session.currency || "BRL").toUpperCase(),
    eventId: `stripe_purchase_${session.id}`,
    eventKey: `stripe_checkout_${session.id}`,
  };
}

/**
 * Diferencia primeira assinatura, reassinatura e pagamentos avulsos (Pix)
 * para evitar contabilização duplicada de novas aquisições.
 */
export function classifyCheckoutPurchase(
  mode: "subscription" | "payment",
  hasPriorPurchase: boolean
): {
  eventName: "Purchase";
  purchaseType: PurchaseType;
  isNewAcquisition: boolean;
} {
  if (mode === "subscription") {
    return hasPriorPurchase
      ? {
          eventName: "Purchase",
          purchaseType: "resubscription",
          isNewAcquisition: false,
        }
      : {
          eventName: "Purchase",
          purchaseType: "first_subscription",
          isNewAcquisition: true,
        };
  }

  return hasPriorPurchase
    ? {
        eventName: "Purchase",
        purchaseType: "one_time_pix_renewal",
        isNewAcquisition: false,
      }
    : {
        eventName: "Purchase",
        purchaseType: "one_time_pix",
        isNewAcquisition: true,
      };
}

export type ValidatedRenewalResult =
  | {
      valid: true;
      amount: number;
      currency: string;
      eventId: string;
      eventKey: string;
      eventName: "SubscriptionRenewal";
      purchaseType: "subscription_renewal";
      isNewAcquisition: false;
    }
  | { valid: false; reason: string };

/**
 * Valida faturas de renovação (`invoice.paid`).
 * Ignora `billing_reason === "subscription_create"` para não duplicar com `checkout.session.completed`.
 */
export function validateRenewalInvoice(
  invoice: InvoiceLike | null | undefined
): ValidatedRenewalResult {
  if (!invoice || !invoice.id) {
    return { valid: false, reason: "missing_invoice" };
  }
  if (invoice.status !== "paid") {
    return { valid: false, reason: "invoice_not_paid" };
  }
  if (invoice.billing_reason !== "subscription_cycle") {
    return { valid: false, reason: "not_renewal_cycle" };
  }
  const amountPaid = typeof invoice.amount_paid === "number" ? invoice.amount_paid : 0;
  if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
    return { valid: false, reason: "zero_or_invalid_amount" };
  }

  return {
    valid: true,
    amount: Math.round(amountPaid) / 100,
    currency: (invoice.currency || "BRL").toUpperCase(),
    eventId: `stripe_renewal_${invoice.id}`,
    eventKey: `stripe_invoice_${invoice.id}`,
    eventName: "SubscriptionRenewal",
    purchaseType: "subscription_renewal",
    isNewAcquisition: false,
  };
}
