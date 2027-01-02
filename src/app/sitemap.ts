import type { MetadataRoute } from "next";
import { AUDIENCE_PAGES } from "@/lib/audience-pages";
import { getCanonicalSiteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getCanonicalSiteUrl();
  const lastModified = new Date();

  const corePages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/demo`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/cadastro`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/originals`, lastModified, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/sobre`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/suporte`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/login`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/termos`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/privacidade`, lastModified, changeFrequency: "yearly", priority: 0.3 },
  ];

  const audienceUrls: MetadataRoute.Sitemap = AUDIENCE_PAGES.map((p) => ({
    url: `${baseUrl}/para/${p.slug}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...corePages, ...audienceUrls];
}
