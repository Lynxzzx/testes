export type VerifiedTestimonial = {
  id: string;
  name: string;
  role: string;
  company?: string;
  quote: string;
  avatarUrl?: string;
  verifiedAt: string;
};

/**
 * Adicione aqui apenas depoimentos reais e expressamente autorizados pelos usuários.
 * Enquanto estiver vazio, nenhum card de depoimento é exibido na landing page.
 */
export const VERIFIED_TESTIMONIALS: VerifiedTestimonial[] = [];

export const PUBLIC_SUPPORT = {
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
  whatsapp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "",
  domain: "usepropoz.com.br",
};
