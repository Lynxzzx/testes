import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Propoz — Propostas comerciais",
    short_name: "Propoz",
    description:
      "Transforme mensagens do WhatsApp em propostas comerciais profissionais com aviso de abertura e aprovação pelo celular.",
    start_url: "/dashboard/propostas/nova",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#4f46e5",
    lang: "pt-BR",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
