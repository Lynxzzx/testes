import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import { getCanonicalSiteUrl } from "@/lib/site-url";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

function safeMetadataBase(): URL {
  try {
    return new URL(getCanonicalSiteUrl());
  } catch {
    return new URL("https://www.usepropoz.com.br");
  }
}

export const metadata: Metadata = {
  metadataBase: safeMetadataBase(),
  alternates: { canonical: "/" },
  title: {
    default: "Propoz — Propostas comerciais e CRM inteligente com IA",
    template: "%s · Propoz",
  },
  description:
    "Transforme mensagens do WhatsApp em propostas comerciais profissionais em PDF e link interativo, com aviso de abertura e aprovação pelo celular. usepropoz.com.br",
  openGraph: {
    title: "Propoz • usepropoz.com.br",
    description:
      "Cole a mensagem do cliente, gere uma proposta personalizada, envie o link e saiba quando ele abriu ou aprovou.",
    locale: "pt_BR",
    type: "website",
    url: "/",
  },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
