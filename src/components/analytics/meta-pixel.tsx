"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import {
  captureAcquisitionFromUrl,
  createEventId,
  getCookieConsent,
  trackMetaEvent,
} from "@/lib/tracking";

const PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || "").trim();

export function MetaPixel() {
  const pathname = usePathname();
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    captureAcquisitionFromUrl();
    setConsented(getCookieConsent() === "accepted");

    const onChange = (ev: Event) => {
      const detail = (ev as CustomEvent<"accepted" | "essential">).detail;
      setConsented(detail === "accepted");
    };
    window.addEventListener("propoz:consent-changed", onChange);
    return () => window.removeEventListener("propoz:consent-changed", onChange);
  }, []);

  useEffect(() => {
    if (!PIXEL_ID || !consented) return;
    // Evita disparar PageView em links privados com conteúdo de clientes
    if (pathname.startsWith("/p/")) return;
    trackMetaEvent({
      eventName: "PageView",
      eventId: createEventId("pv"),
    });
  }, [pathname, consented]);

  if (!PIXEL_ID || !consented) return null;

  return (
    <Script
      id="meta-pixel-init"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${PIXEL_ID.replace(/[^0-9]/g, "")}');
        `,
      }}
    />
  );
}
