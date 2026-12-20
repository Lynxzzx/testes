import { z } from "zod";

export const companySchema = z.object({
  name: z.string().trim().max(160).default(""),
  cnpj: z.string().trim().max(32).default(""),
  email: z.string().trim().max(160).default(""),
  phone: z.string().trim().max(40).default(""),
  website: z.string().trim().max(200).default(""),
  address: z.string().trim().max(300).default(""),
  responsible: z.string().trim().max(120).default(""),
  about: z.string().trim().max(2000).default(""),
  differentials: z.string().trim().max(2000).default(""),
});

export const toneSchema = z.enum(["formal", "consultivo", "direto"]);

export const sectionSchema = z.enum([
  "resumo",
  "contexto",
  "escopo",
  "metodologia",
  "cronograma",
  "investimento",
  "diferenciais",
  "termos",
  "proximos",
]);

export const serviceItemSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do serviço").max(120),
  price: z.coerce.number().min(0, "Valor inválido").max(10_000_000),
  unit: z.enum(["projeto", "mensal", "hora"]).default("projeto"),
  description: z.string().trim().max(300).optional().default(""),
});

export const generateSchema = z.object({
  title: z.string().trim().max(160).optional().default(""),
  clientName: z.string().trim().max(160).optional().default(""),
  brief: z
    .string()
    .trim()
    .min(20, "Cole a mensagem do cliente com pelo menos 20 caracteres")
    .max(15000, "A mensagem pode ter no máximo 15.000 caracteres"),
  tone: toneSchema,
  customInstructions: z.string().trim().max(1000).optional().default(""),
  sections: z.array(sectionSchema).min(1, "Selecione ao menos uma seção"),
  company: companySchema.optional().default({
    name: "",
    cnpj: "",
    email: "",
    phone: "",
    website: "",
    address: "",
    responsible: "",
    about: "",
    differentials: "",
  }),
  saveAsDefault: z.boolean().optional().default(false),
  suggestMarketPricing: z.boolean().optional().default(false),
  includePackages: z.boolean().optional().default(false),
  fastCloseEnabled: z.boolean().optional().default(false),
  fastCloseWindow: z
    .enum(["24h", "48h", "3d", "5d", "7d"])
    .optional()
    .default("48h"),
  fastCloseBonus: z.string().trim().max(300).optional().default(""),
});

export const updateProposalSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  slug: z.string().trim().max(64).optional(),
  clientName: z.string().trim().max(160).optional(),
  content: z.string().max(100_000).optional(),
  status: z.enum(["draft", "sent", "approved", "rejected", "final"]).optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(100),
  email: z.string().trim().toLowerCase().email("Email inválido"),
  password: z.string().min(8, "A senha precisa ter ao menos 8 caracteres").max(100),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  brandSlug: z.string().trim().max(50).optional(),
  company: companySchema.partial().optional(),
  services: z.array(serviceItemSchema).max(50).optional(),
  logo: z
    .string()
    .max(450_000, "Logo muito grande (máx. ~300KB)")
    .refine((v) => v === "" || /^data:image\/(png|jpe?g);base64,/.test(v), "Formato de logo inválido (use PNG ou JPG)")
    .optional(),
  brandColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida (use formato hexadecimal #RRGGBB)")
    .optional(),
  tone: toneSchema.optional(),
  onboarded: z.boolean().optional(),
});
