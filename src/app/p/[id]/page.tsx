import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { PublicProposalView } from "@/components/proposal/public-proposal-view";
import { connectDB } from "@/lib/db";
import { loadPublicProposalData } from "@/lib/public-proposal-loader";
import { Proposal, type ProposalDoc } from "@/models/Proposal";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const noindex = { index: false, follow: false };
  if (!isValidObjectId(id)) return { title: "Proposta Comercial", robots: noindex };

  await connectDB();
  const proposal = await Proposal.findById(id).select("title company").lean();
  if (!proposal) return { title: "Proposta Comercial", robots: noindex };

  return {
    title: `${proposal.title}${proposal.company?.name ? ` · ${proposal.company.name}` : ""}`,
    description: "Visualize a proposta comercial completa e aprove online.",
    robots: noindex,
  };
}

export default async function PublicProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();

  await connectDB();
  const proposal = await Proposal.findById(id).lean();
  if (!proposal || !proposal.content) notFound();

  const data = await loadPublicProposalData(proposal as ProposalDoc);
  return <PublicProposalView proposal={data} />;
}
