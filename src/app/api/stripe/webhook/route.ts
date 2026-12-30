import type Stripe from "stripe";
import { hasServerMarketingConsent } from "@/lib/consent-server";
import { connectDB } from "@/lib/db";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import {
  classifyCheckoutPurchase,
  validatePaidCheckoutSession,
  validateRenewalInvoice,
} from "@/lib/purchase-tracking";
import { ACTIVE_STATUSES, getPeriodEnd, getStripe } from "@/lib/stripe";
import { ConversionEvent } from "@/models/ConversionEvent";
import { User } from "@/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isDuplicateKeyError(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && (err as { code?: number }).code === 11000);
}

async function syncSubscription(sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const isActive = ACTIVE_STATUSES.includes(sub.status);
  const userId = sub.metadata?.userId;

  await connectDB();
  const filter = userId ? { _id: userId } : { stripeCustomerId: customerId };
  await User.updateOne(filter, {
    $set: {
      plan: isActive ? "pro" : "free",
      stripeCustomerId: customerId,
      stripeSubscriptionId: sub.id,
      subscriptionStatus: sub.status,
      currentPeriodEnd: getPeriodEnd(sub),
    },
  });
}

async function activateOneTimePro(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid") return;
  const userId = session.metadata?.userId || session.client_reference_id;
  const customerId =
    typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (!userId && !customerId) return;

  await connectDB();
  const filter = userId ? { _id: userId } : { stripeCustomerId: customerId };
  const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await User.updateOne(filter, {
    $set: {
      plan: "pro",
      ...(customerId ? { stripeCustomerId: customerId } : {}),
      subscriptionStatus: "active",
      currentPeriodEnd: periodEnd,
    },
  });
}

async function recordVerifiedCheckoutPurchase(
  session: Stripe.Checkout.Session
): Promise<void> {
  // Exige payment_status === "paid" e amount_total > 0 (nunca aceita apenas status active/trialing)
  const validated = validatePaidCheckoutSession(session);
  if (!validated.valid) return;

  await connectDB();

  const existing = await ConversionEvent.findOne({ eventKey: validated.eventKey })
    .select("_id capiSent")
    .lean();
  if (existing?.capiSent) return;

  const dbUser = await User.findById(validated.ownerId)
    .select("email marketingConsent")
    .lean();

  const priorCount = await ConversionEvent.countDocuments({
    user: validated.ownerId,
    eventKey: { $ne: validated.eventKey },
  });
  const classified = classifyCheckoutPurchase(validated.mode, priorCount > 0);

  if (!existing) {
    try {
      await ConversionEvent.create({
        eventKey: validated.eventKey,
        user: validated.ownerId,
        eventName: classified.eventName,
        purchaseType: classified.purchaseType,
        isNewAcquisition: classified.isNewAcquisition,
        stripeSessionId: session.id,
        amount: validated.amount,
        currency: validated.currency,
        capiSent: false,
      });
    } catch (err) {
      if (isDuplicateKeyError(err)) {
        // Outro webhook concorrente já criou o registro para este eventKey
        return;
      }
      throw err;
    }
  }

  const marketingAllowed = hasServerMarketingConsent({
    persistedConsent: (dbUser as { marketingConsent?: string } | null)?.marketingConsent,
    metadataConsent: session.metadata?.marketingConsent,
  });
  if (!marketingAllowed) return;

  const customerEmail =
    session.customer_details?.email || session.customer_email || dbUser?.email || undefined;

  const result = await sendMetaCapiEvent({
    eventName: classified.eventName,
    eventId: validated.eventId,
    email: customerEmail,
    userId: validated.ownerId,
    customData: {
      value: validated.amount,
      currency: validated.currency,
      content_name: "Propoz Pro",
      payment_method: validated.mode === "payment" ? "pix" : "subscription",
      purchase_type: classified.purchaseType,
      is_new_acquisition: String(classified.isNewAcquisition),
    },
  });

  if (result.sent) {
    await ConversionEvent.updateOne(
      { eventKey: validated.eventKey },
      { $set: { capiSent: true } }
    ).catch(() => {});
  }
}

async function recordVerifiedRenewalInvoice(invoice: Stripe.Invoice): Promise<void> {
  // Ignora subscription_create para nunca duplicar com checkout.session.completed
  const validated = validateRenewalInvoice({
    id: invoice.id,
    status: invoice.status,
    amount_paid: invoice.amount_paid,
    currency: invoice.currency,
    billing_reason: invoice.billing_reason,
  });
  if (!validated.valid) return;

  const customerId =
    typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
  if (!customerId) return;

  await connectDB();
  const dbUser = await User.findOne({ stripeCustomerId: customerId })
    .select("_id email marketingConsent")
    .lean();
  if (!dbUser) return;

  try {
    await ConversionEvent.create({
      eventKey: validated.eventKey,
      user: dbUser._id,
      eventName: validated.eventName,
      purchaseType: validated.purchaseType,
      isNewAcquisition: false,
      stripeInvoiceId: invoice.id,
      amount: validated.amount,
      currency: validated.currency,
      capiSent: false,
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) return;
    throw err;
  }

  const marketingAllowed = hasServerMarketingConsent({
    persistedConsent: (dbUser as { marketingConsent?: string } | null)?.marketingConsent,
  });
  if (!marketingAllowed) return;

  const result = await sendMetaCapiEvent({
    eventName: validated.eventName,
    eventId: validated.eventId,
    email: invoice.customer_email || dbUser.email || undefined,
    userId: dbUser._id.toString(),
    customData: {
      value: validated.amount,
      currency: validated.currency,
      content_name: "Propoz Pro Renewal",
      payment_method: "subscription",
      purchase_type: validated.purchaseType,
      is_new_acquisition: "false",
    },
  });

  if (result.sent) {
    await ConversionEvent.updateOne(
      { eventKey: validated.eventKey },
      { $set: { capiSent: true } }
    ).catch(() => {});
  }
}

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new Response("Webhook não configurado", { status: 400 });

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    const payload = await req.text();
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    console.error("[stripe/webhook] assinatura inválida", err);
    return new Response("Assinatura inválida", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.subscription) {
          const subId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          if (!sub.metadata?.userId && session.client_reference_id) {
            sub.metadata = { ...sub.metadata, userId: session.client_reference_id };
          }
          await syncSubscription(sub);
        } else if (session.mode === "payment") {
          await activateOneTimePro(session);
        }
        await recordVerifiedCheckoutPurchase(session);
        break;
      }
      case "invoice.paid":
        await recordVerifiedRenewalInvoice(event.data.object as Stripe.Invoice);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      default:
        break;
    }
  } catch (err) {
    console.error(`[stripe/webhook] erro ao processar ${event.type}`, err);
    return new Response("Erro ao processar evento", { status: 500 });
  }

  return Response.json({ received: true });
}
