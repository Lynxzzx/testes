export const CONSENT_COOKIE_NAME = "propoz_consent";

export type ConsentState = "accepted" | "essential" | null;

export function readConsentFromCookieHeader(cookieHeader?: string | null): ConsentState {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === CONSENT_COOKIE_NAME) {
      const val = decodeURIComponent(rest.join("=")).trim();
      if (val === "accepted" || val === "essential") return val;
      return null;
    }
  }
  return null;
}

/**
 * Resolve o consentimento de marketing no servidor com opt-out prioritário (LGPD).
 * Default seguro: false (opt-in explícito obrigatório).
 */
export function hasServerMarketingConsent(opts: {
  cookieHeader?: string | null;
  persistedConsent?: string | null;
  metadataConsent?: string | null;
}): boolean {
  const cookieConsent = readConsentFromCookieHeader(opts.cookieHeader);
  if (cookieConsent === "essential") return false;
  if (cookieConsent === "accepted") return true;

  // Em eventos assíncronos (ex.: webhook do Stripe), não há cookie do navegador.
  if (opts.persistedConsent === "essential" || opts.metadataConsent === "essential") {
    return false;
  }
  if (opts.persistedConsent === "accepted" || opts.metadataConsent === "accepted") {
    return true;
  }

  return false;
}
