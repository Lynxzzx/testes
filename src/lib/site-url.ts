const DEFAULT_PROD_URL = "https://www.usepropoz.com.br";

/**
 * Retorna a URL canônica oficial do site sem barra final.
 * Em produção / Vercel, impede vazamento acidental de `localhost` vindo de
 * `NEXT_PUBLIC_APP_URL` mal configurado (como ocorria no robots.txt/sitemap.xml).
 */
export function getCanonicalSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || "").trim();
  const isProd = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";

  if (raw) {
    const normalized = raw.startsWith("http") ? raw : `https://${raw}`;
    try {
      const parsed = new URL(normalized);
      const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(parsed.hostname);
      if (!(isProd && isLocal)) {
        return parsed.origin.replace(/\/+$/, "");
      }
    } catch {
      /* fallback abaixo */
    }
  }

  return DEFAULT_PROD_URL;
}
