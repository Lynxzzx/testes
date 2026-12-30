import { createHash } from "node:crypto";
import type { AllowedMetaEvent } from "@/lib/tracking";

function sha256(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export type MetaCapiInput = {
  eventName: AllowedMetaEvent;
  eventId: string;
  sourceUrl?: string;
  email?: string;
  userId?: string;
  clientIp?: string;
  userAgent?: string;
  fbp?: string;
  fbc?: string;
  customData?: {
    value?: number;
    currency?: string;
    content_name?: string;
    payment_method?: string;
    purchase_type?: string;
    is_new_acquisition?: string;
  };
};

/**
 * Envia evento server-side para a Meta Conversions API com deduplicação por event_id.
 * Nunca envia conteúdo de propostas, mensagens de clientes ou documentos pessoais.
 */
export async function sendMetaCapiEvent(
  input: MetaCapiInput
): Promise<{ sent: boolean; reason?: string }> {
  const pixelId = (
    process.env.META_PIXEL_ID ||
    process.env.NEXT_PUBLIC_META_PIXEL_ID ||
    ""
  ).trim();
  const accessToken = (process.env.META_CAPI_ACCESS_TOKEN || "").trim();

  if (!pixelId || !accessToken) {
    return { sent: false, reason: "not_configured" };
  }

  const userData: Record<string, unknown> = {};
  if (input.email) userData.em = [sha256(input.email)];
  if (input.userId) userData.external_id = [sha256(input.userId)];
  if (input.clientIp) userData.client_ip_address = input.clientIp;
  if (input.userAgent) userData.client_user_agent = input.userAgent;
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;

  const cleanCustomData: Record<string, string | number> = {};
  if (input.customData?.value !== undefined) cleanCustomData.value = input.customData.value;
  if (input.customData?.currency) cleanCustomData.currency = input.customData.currency;
  if (input.customData?.content_name) {
    cleanCustomData.content_name = input.customData.content_name.slice(0, 80);
  }
  if (input.customData?.payment_method) {
    cleanCustomData.payment_method = input.customData.payment_method.slice(0, 32);
  }
  if (input.customData?.purchase_type) {
    cleanCustomData.purchase_type = input.customData.purchase_type.slice(0, 40);
  }
  if (input.customData?.is_new_acquisition) {
    cleanCustomData.is_new_acquisition = input.customData.is_new_acquisition.slice(0, 10);
  }

  const body: Record<string, unknown> = {
    data: [
      {
        event_name: input.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: input.eventId,
        action_source: "website",
        ...(input.sourceUrl ? { event_source_url: input.sourceUrl.slice(0, 500) } : {}),
        user_data: userData,
        ...(Object.keys(cleanCustomData).length > 0 ? { custom_data: cleanCustomData } : {}),
      },
    ],
  };

  const testCode = process.env.META_TEST_EVENT_CODE?.trim();
  if (testCode) body.test_event_code = testCode;

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn("[meta-capi] erro HTTP", res.status, errText.slice(0, 200));
      return { sent: false, reason: `http_${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.warn("[meta-capi] falha de rede:", (err as Error)?.message);
    return { sent: false, reason: "network_error" };
  }
}
