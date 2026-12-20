export const RESERVED_BRAND_SLUGS = new Set([
  "api",
  "dashboard",
  "login",
  "cadastro",
  "onboarding",
  "p",
  "demo",
  "admin",
  "auth",
  "pricing",
  "planos",
  "sobre",
  "termos",
  "privacidade",
  "contato",
  "blog",
  "app",
  "www",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function slugifySegment(raw: string, maxLen = 48): string {
  const normalized = (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  if (!normalized) return "";
  if (normalized.length <= maxLen) return normalized;
  return normalized.slice(0, maxLen).replace(/-+$/g, "");
}

export function isValidSlugSegment(slug: string): boolean {
  if (!slug || slug.length < 2 || slug.length > 60) return false;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function deriveBrandSlug(
  companyName?: string | null,
  userName?: string | null,
  email?: string | null
): string {
  const emailPrefix = email ? email.split("@")[0] : "";
  const candidate =
    slugifySegment(companyName || "", 32) ||
    slugifySegment(userName || "", 32) ||
    slugifySegment(emailPrefix || "", 32) ||
    "studio";

  const base = candidate.length < 2 ? `${candidate}-pro` : candidate;
  if (RESERVED_BRAND_SLUGS.has(base)) {
    return `${base}-studio`;
  }
  return base;
}

export function buildPublicProposalPath(opts: {
  id: string;
  brandSlug?: string | null;
  slug?: string | null;
}): string {
  const brand = (opts.brandSlug || "").toLowerCase().trim();
  const slug = (opts.slug || "").toLowerCase().trim();
  if (
    isValidSlugSegment(brand) &&
    isValidSlugSegment(slug) &&
    !RESERVED_BRAND_SLUGS.has(brand)
  ) {
    return `/${brand}/${slug}`;
  }
  return `/p/${opts.id}`;
}
