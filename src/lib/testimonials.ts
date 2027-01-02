export type VerifiedTestimonial = {
  id: string;
  name: string;
  role: string;
  company?: string;
  quote: string;
  avatarUrl?: string;
  verifiedAt: string;
};

export type VerifiedCaseStudy = {
  id: string;
  title: string;
  clientSegment: string;
  summary: string;
  verifiedOutcome: string;
};

export type FounderInfo = {
  name: string;
  role: string;
  story: string;
  avatarUrl?: string;
};

export type CompanyLegalInfo = {
  legalName: string;
  cnpj: string;
  address: string;
};

/**
 * Adicione aqui apenas dados reais e expressamente autorizados.
 * Enquanto estiverem vazios/null, nenhuma estrutura fictícia é exibida.
 */
export const VERIFIED_TESTIMONIALS: VerifiedTestimonial[] = [];
export const VERIFIED_CASES: VerifiedCaseStudy[] = [];
export const FOUNDER_INFO: FounderInfo | null = null;
export const COMPANY_LEGAL_INFO: CompanyLegalInfo | null = null;

export const PUBLIC_SUPPORT = {
  email: (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "").trim(),
  whatsapp: (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "").trim(),
  domain: "usepropoz.com.br",
};
