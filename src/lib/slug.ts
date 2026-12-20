import { connectDB } from "@/lib/db";
import {
  deriveBrandSlug,
  isValidSlugSegment,
  RESERVED_BRAND_SLUGS,
  slugifySegment,
} from "@/lib/slug-shared";
import { Proposal } from "@/models/Proposal";
import { User } from "@/models/User";

export {
  buildPublicProposalPath,
  deriveBrandSlug,
  isValidSlugSegment,
  RESERVED_BRAND_SLUGS,
  slugifySegment,
} from "@/lib/slug-shared";

export async function ensureUserBrandSlug(userId: string): Promise<string> {
  await connectDB();
  const user = await User.findById(userId)
    .select("brandSlug name email company.name")
    .lean();
  if (!user) return "studio";

  if (
    user.brandSlug &&
    isValidSlugSegment(user.brandSlug) &&
    !RESERVED_BRAND_SLUGS.has(user.brandSlug)
  ) {
    return user.brandSlug;
  }

  const base = deriveBrandSlug(user.company?.name, user.name, user.email);
  let candidate = base;
  let counter = 2;

  while (true) {
    if (!RESERVED_BRAND_SLUGS.has(candidate)) {
      const exists = await User.findOne({
        brandSlug: candidate,
        _id: { $ne: user._id },
      })
        .select("_id")
        .lean();
      if (!exists) break;
    }
    candidate = `${base}-${counter}`;
    counter += 1;
    if (counter > 200) {
      candidate = `${base}-${user._id.toString().slice(-4)}`;
      break;
    }
  }

  await User.updateOne({ _id: user._id }, { $set: { brandSlug: candidate } });
  return candidate;
}

export async function generateUniqueProposalSlug(
  userId: string,
  title: string,
  excludeProposalId?: string
): Promise<string> {
  await connectDB();
  const cleaned = slugifySegment(title, 48);
  const base = cleaned.length >= 2 ? cleaned : "proposta";

  let candidate = base;
  let counter = 2;

  while (true) {
    const query: Record<string, unknown> = { user: userId, slug: candidate };
    if (excludeProposalId) {
      query._id = { $ne: excludeProposalId };
    }
    const exists = await Proposal.findOne(query).select("_id").lean();
    if (!exists) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
    if (counter > 200) {
      return `${base}-${Date.now().toString(36).slice(-4)}`;
    }
  }
}
