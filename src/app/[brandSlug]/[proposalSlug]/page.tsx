import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicProposalView } from "@/components/proposal/public-proposal-view";
import { connectDB } from "@/lib/db";
import { loadPublicProposalData } from "@/lib/public-proposal-loader";
import { RESERVED_BRAND_SLUGS } from "@/lib/slug";
import { Proposal, type ProposalDoc } from "@/models/Proposal";
import { User, type UserDoc } from "@/models/User";

export const dynamic = "force-dynamic";

async function findBySlugs(brandSlug: string, proposalSlug: string) {
  const cleanBrand = brandSlug.toLowerCase().trim();
  const cleanSlug = proposalSlug.toLowerCase().trim();
  if (!cleanBrand || !cleanSlug || RESERVED_BRAND_SLUGS.has(cleanBrand)) {
    return null;
  }

  await connectDB();
  const owner = await User.findOne({ brandSlug: cleanBrand }).lean();
  if (!owner) return null;

  const proposal = await Proposal.findOne({ user: owner._id, slug: cleanSlug }).lean();
  if (!proposal || !proposal.content) return null;

  return { owner: owner as UserDoc, proposal: proposal as ProposalDoc };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brandSlug: string; proposalSlug: string }>;
}): Promise<Metadata> {
  const { brandSlug, proposalSlug } = await params;
  const noindex = { index: false, follow: false };
  const found = await findBySlugs(brandSlug, proposalSlug);
  if (!found) return { title: "Proposta Comercial", robots: noindex };

  const { proposal, owner } = found;
  const brandName = proposal.company?.name || owner.company?.name || owner.name || "";
  return {
    title: `${proposal.title}${brandName ? ` · ${brandName}` : ""}`,
    description: "Visualize a proposta comercial completa e aprove online.",
    robots: noindex,
  };
}

export default async function BrandedPublicProposalPage({
  params,
}: {
  params: Promise<{ brandSlug: string; proposalSlug: string }>;
}) {
  const { brandSlug, proposalSlug } = await params;
  const found = await findBySlugs(brandSlug, proposalSlug);
  if (!found) notFound();

  const data = await loadPublicProposalData(found.proposal, found.owner);
  return <PublicProposalView proposal={data} />;
}
