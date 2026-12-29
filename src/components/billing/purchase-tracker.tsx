"use client";

import { useEffect } from "react";
import { hasFiredOnce, markFiredOnce, trackMetaEvent } from "@/lib/tracking";

export function PurchaseTracker({ sessionId }: { sessionId: string }) {
  useEffect(() => {
    if (!sessionId) return;
    const guardKey = `propoz_purchase_${sessionId}`;
    if (hasFiredOnce(guardKey)) return;
    markFiredOnce(guardKey);
    trackMetaEvent({
      eventName: "Purchase",
      eventId: `stripe_purchase_${sessionId}`,
      customData: {
        value: 39,
        currency: "BRL",
        content_name: "Propoz Pro",
      },
      sendCapi: false,
    });
  }, [sessionId]);

  return null;
}
