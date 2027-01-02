import { Hero } from "@/components/landing/hero";
import {
  Examples,
  Faq,
  Features,
  FinalCta,
  HowItWorks,
  Pricing,
  RealSocialProof,
  SiteFooter,
  SocialProof,
  ViewTrackingSpotlight,
} from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header";
import { StickyMobileCta } from "@/components/landing/sticky-mobile-cta";
import { TryPropozPreview } from "@/components/landing/try-propoz-preview";
import { auth } from "@/lib/auth";
import { getCanonicalSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const session = await auth();
  const siteUrl = getCanonicalSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Propoz",
        url: siteUrl,
      },
      {
        "@type": "SoftwareApplication",
        name: "Propoz",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: siteUrl,
        description:
          "Transforme mensagens do WhatsApp em propostas comerciais profissionais em PDF e link interativo, com aviso de abertura e aprovação pelo celular.",
        offers: [
          { "@type": "Offer", name: "Free", price: "0", priceCurrency: "BRL" },
          { "@type": "Offer", name: "Pro", price: "39", priceCurrency: "BRL" },
        ],
      },
    ],
  };

  return (
    <>
      <SiteHeader loggedIn={!!session?.user} />
      <main>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Hero />
        <SocialProof />
        <TryPropozPreview />
        <HowItWorks />
        <ViewTrackingSpotlight />
        <Examples />
        <RealSocialProof />
        <Features />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
      <StickyMobileCta />
    </>
  );
}
