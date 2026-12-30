"use client";

import { useEffect } from "react";
import { hasFiredOnce, markFiredOnce, trackMetaEvent } from "@/lib/tracking";

export function PurchaseTracker({
  sessionId,
  value,
  currency,
  purchaseType,
  isNewAcquisition,
}: {
  sessionId: string;
  value: number;
  currency: string;
  purchaseType: string;
  isNewAcquisition: boolean;
}) {
  useEffect(() => {
    if (!sessionId || value <= 0) return;
    const guardKey = `propoz_purchase_${sessionId}`;
    if (hasFiredOnce(guardKey)) return;
    markFiredOnce(guardKey);
    trackMetaEvent({
      eventName: "Purchase",
      eventId: `stripe_purchase_${sessionId}`,
      customData: {
        value,
        currency,
        content_name: "Propoz Pro",
        purchase_type: purchaseType,
        is_new_acquisition: String(isNewAcquisition),
      },
      sendCapi: false,
    });
  }, [sessionId, value, currency, purchaseType, isNewAcquisition]);

  return null;
}
