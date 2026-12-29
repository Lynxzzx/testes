"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "sonner";
import { CookieConsentBanner } from "@/components/analytics/cookie-consent";
import { MetaPixel } from "@/components/analytics/meta-pixel";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <MetaPixel />
      <CookieConsentBanner />
      <Toaster position="top-center" richColors closeButton />
    </SessionProvider>
  );
}
