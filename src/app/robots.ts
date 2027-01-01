import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://www.usepropoz.com.br").replace(
    /\/+$/,
    ""
  );

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard/", "/api/", "/onboarding", "/p/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
