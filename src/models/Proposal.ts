import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const ProposalSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    clientId: { type: Schema.Types.ObjectId, ref: "Client", index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, default: "", lowercase: true, trim: true },
    clientName: { type: String, default: "", trim: true },
    brief: { type: String, required: true },
    tone: { type: String, enum: ["formal", "consultivo", "direto"], default: "consultivo" },
    customInstructions: { type: String, default: "" },
    sections: { type: [String], default: [] },
    suggestMarketPricing: { type: Boolean, default: false },
    includePackages: { type: Boolean, default: false },

    // Campos de CRM e Funil de Vendas
    crmStage: {
      type: String,
      enum: ["lead", "created", "sent", "negotiation", "won", "lost"],
      default: "created",
    },
    dealValue: { type: Number, default: 0 },
    temperature: {
      type: String,
      enum: ["cold", "warm", "hot"],
      default: "warm",
    },
    lostReason: { type: String, default: "" },
    lostNotes: { type: String, default: "" },
    nextFollowUpAt: { type: Date },
    nextFollowUpTask: { type: String, default: "" },
    sentAt: { type: Date },

    // Condição especial / bônus por fechamento rápido
    fastCloseEnabled: { type: Boolean, default: false },
    fastCloseWindow: { type: String, default: "" },
    fastCloseDeadline: { type: Date },
    fastCloseBonus: { type: String, default: "" },

    // Snapshot dos dados da empresa no momento da geração
    company: {
      name: String,
      cnpj: String,
      email: String,
      phone: String,
      website: String,
      address: String,
      responsible: String,
      about: String,
      differentials: String,
      logo: String,
      brandColor: String,
    },

    content: { type: String, default: "" }, // Markdown
    // Análise privada de riscos e oportunidades (visível apenas para o autor no dashboard)
    riskRadar: {
      type: [
        new Schema(
          {
            type: {
              type: String,
              enum: ["warning", "opportunity"],
              default: "warning",
            },
            title: { type: String, default: "" },
            description: { type: String, default: "" },
            clause: { type: String, default: "" },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ["generating", "draft", "sent", "approved", "rejected", "final", "error"],
      default: "generating",
    },
    aiModel: { type: String, default: "" },
    error: { type: String, default: "" },

    // Rastreamento do link público interativo (/p/[id] ou /[brandSlug]/[slug]) e Assinatura Digital
    introMedia: {
      type: { type: String, enum: ["audio", "video", ""], default: "" },
      dataUrl: { type: String, default: "" },
      durationSec: { type: Number, default: 0 },
      caption: { type: String, default: "" },
    },
    viewCount: { type: Number, default: 0 },
    lastViewedAt: { type: Date },
    approvedAt: { type: Date },
    approvedByName: { type: String, default: "" },
    approvedByEmail: { type: String, default: "" },
    signerName: { type: String, default: "" },
    signerDocument: { type: String, default: "" },
    signatureImage: { type: String, default: "" },
    signedAt: { type: Date },
    signerIp: { type: String, default: "" },
    selectedPackageName: { type: String, default: "" },
    selectedPackageAmount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ProposalSchema.index({ user: 1, createdAt: -1 });
ProposalSchema.index({ user: 1, slug: 1 });

export type ProposalDoc = InferSchemaType<typeof ProposalSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const Proposal: Model<ProposalDoc> =
  (mongoose.models.Proposal as Model<ProposalDoc>) ||
  mongoose.model<ProposalDoc>("Proposal", ProposalSchema);
