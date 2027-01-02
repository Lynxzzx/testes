import { auth } from "@/lib/auth";
import { getPlan } from "@/lib/usage";
import { Activity } from "@/models/Activity";
import { Client } from "@/models/Client";
import { Proposal, type ProposalDoc } from "@/models/Proposal";
import { User, type UserDoc } from "@/models/User";

export type IntroMediaPayload = {
  type: "audio" | "video";
  dataUrl: string;
  durationSec: number;
  caption?: string;
};

export type PublicProposalData = {
  id: string;
  title: string;
  clientName: string;
  content: string;
  status: string;
  createdAt: string;
  approvedAt?: string | null;
  approvedByName?: string;
  signerName?: string;
  signerDocument?: string;
  signatureImage?: string;
  signedAt?: string | null;
  signerIp?: string;
  selectedPackageName?: string;
  selectedPackageAmount?: number;
  watermark: boolean;
  introMedia?: IntroMediaPayload | null;
  demoAudioText?: string;
  company: {
    name?: string;
    cnpj?: string;
    email?: string;
    phone?: string;
    website?: string;
    address?: string;
    responsible?: string;
    logo?: string;
    brandColor?: string;
  };
};

export async function loadPublicProposalData(
  proposal: ProposalDoc,
  knownOwner?: UserDoc | null
): Promise<PublicProposalData> {
  const [session, owner] = await Promise.all([
    auth(),
    knownOwner !== undefined ? Promise.resolve(knownOwner) : User.findById(proposal.user).lean(),
  ]);

  const isOwner = session?.user?.id === proposal.user.toString();

  // Registra visualização quando aberta pelo cliente (não pelo próprio autor logado)
  if (!isOwner) {
    const now = new Date();
    const shouldPromoteToSent =
      !proposal.crmStage || proposal.crmStage === "lead" || proposal.crmStage === "created";

    await Promise.all([
      Proposal.updateOne(
        { _id: proposal._id },
        {
          $inc: { viewCount: 1 },
          $set: {
            lastViewedAt: now,
            temperature: "hot",
            ...(shouldPromoteToSent ? { crmStage: "sent" } : {}),
            ...(proposal.status === "draft" ? { status: "sent", sentAt: proposal.sentAt || now } : {}),
          },
        }
      ),
      proposal.clientId
        ? Client.updateOne({ _id: proposal.clientId }, { $set: { temperature: "hot" } })
        : Promise.resolve(),
      Activity.create({
        user: proposal.user,
        ...(proposal.clientId ? { client: proposal.clientId } : {}),
        proposal: proposal._id,
        type: "proposal_viewed",
        title: "Cliente visualizou a proposta no link interativo",
        description: `${proposal.title}${proposal.clientName ? ` (${proposal.clientName})` : ""}`,
      }),
    ]).catch(() => {});
  }

  const plan = owner ? getPlan(owner) : { watermark: true };
  const rawMedia = proposal.introMedia;
  const introMedia: IntroMediaPayload | null =
    rawMedia &&
    (rawMedia.type === "audio" || rawMedia.type === "video") &&
    rawMedia.dataUrl
      ? {
          type: rawMedia.type,
          dataUrl: rawMedia.dataUrl,
          durationSec: rawMedia.durationSec ?? 0,
          caption: rawMedia.caption ?? "",
        }
      : null;

  return {
    id: proposal._id.toString(),
    title: proposal.title,
    clientName: proposal.clientName ?? "",
    content: proposal.content,
    status: proposal.status ?? "draft",
    createdAt: proposal.createdAt.toISOString(),
    approvedAt: proposal.approvedAt ? proposal.approvedAt.toISOString() : null,
    approvedByName: proposal.approvedByName ?? "",
    signerName: proposal.signerName ?? "",
    signerDocument: proposal.signerDocument ?? "",
    signatureImage: proposal.signatureImage ?? "",
    signedAt: proposal.signedAt ? proposal.signedAt.toISOString() : null,
    signerIp: proposal.signerIp ?? "",
    selectedPackageName: proposal.selectedPackageName ?? "",
    selectedPackageAmount: proposal.selectedPackageAmount ?? 0,
    watermark: plan.watermark,
    introMedia,
    company: {
      name: proposal.company?.name || owner?.company?.name || "",
      cnpj: proposal.company?.cnpj || owner?.company?.cnpj || "",
      email: proposal.company?.email || owner?.company?.email || "",
      phone: proposal.company?.phone || owner?.company?.phone || "",
      website: proposal.company?.website || owner?.company?.website || "",
      address: proposal.company?.address || owner?.company?.address || "",
      responsible: proposal.company?.responsible || owner?.company?.responsible || "",
      logo: owner?.company?.logo || proposal.company?.logo || "",
      brandColor: owner?.company?.brandColor || proposal.company?.brandColor || "#4f46e5",
    },
  };
}
