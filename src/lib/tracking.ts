export type CookieConsentValue = "accepted" | "essential" | null;

export type AcquisitionParams = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  fbclid?: string;
  landingPath?: string;
};

export type AllowedMetaEvent =
  | "PageView"
  | "DemoStarted"
  | "DemoCompleted"
  | "CompleteRegistration"
  | "FirstProposalCreated"
  | "ProposalShared"
  | "InitiateCheckout"
  | "Purchase"
  | "SubscriptionRenewal";

const CONSENT_KEY = "propoz_cookie_consent";
const CONSENT_COOKIE_NAME = "propoz_consent";
const ACQUISITION_KEY = "propoz_acquisition";

export function getCookieConsent(): CookieConsentValue {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(CONSENT_KEY);
    if (val === "accepted" || val === "essential") return val;
    const cookieVal = readCookie(CONSENT_COOKIE_NAME);
    if (cookieVal === "accepted" || cookieVal === "essential") return cookieVal;
    return null;
  } catch {
    return null;
  }
}

export function setCookieConsent(value: "accepted" | "essential") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
    document.cookie = `${CONSENT_COOKIE_NAME}=${value}; path=/; max-age=15552000; SameSite=Lax`;
    void fetch("/api/tracking/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: value }),
      keepalive: true,
    }).catch(() => {});
    window.dispatchEvent(new CustomEvent("propoz:consent-changed", { detail: value }));
    if (value === "accepted") {
      syncFbcCookieFromAcquisition();
    }
  } catch {
    /* localStorage bloqueado */
  }
}

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

function setFbcCookie(fbclid: string) {
  if (typeof document === "undefined" || !fbclid) return;
  const fbc = `fb.1.${Date.now()}.${fbclid}`;
  document.cookie = `_fbc=${encodeURIComponent(fbc)}; path=/; max-age=${90 * 24 * 3600}; SameSite=Lax`;
}

function classifyOrganicSourceFromReferrer(referrer: string): string {
  if (!referrer) return "direct";
  const lower = referrer.toLowerCase();
  if (lower.includes("tiktok.com")) return "tiktok";
  if (lower.includes("instagram.com")) return "instagram";
  if (lower.includes("facebook.com") || lower.includes("fb.com") || lower.includes("l.wl.co")) {
    return "facebook";
  }
  if (lower.includes("google.")) return "google_organic";
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
  if (lower.includes("linkedin.com")) return "linkedin";
  return "referral";
}

export function captureAcquisitionFromUrl() {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source")?.trim().slice(0, 100);
    const utmMedium = params.get("utm_medium")?.trim().slice(0, 100);
    const utmCampaign = params.get("utm_campaign")?.trim().slice(0, 150);
    const utmContent = params.get("utm_content")?.trim().slice(0, 150);
    const utmTerm = params.get("utm_term")?.trim().slice(0, 150);
    const fbclid = params.get("fbclid")?.trim().slice(0, 200);

    if (utmSource || utmMedium || utmCampaign || utmContent || utmTerm || fbclid) {
      const next: AcquisitionParams = {
        utmSource: utmSource || undefined,
        utmMedium: utmMedium || undefined,
        utmCampaign: utmCampaign || undefined,
        utmContent: utmContent || undefined,
        utmTerm: utmTerm || undefined,
        fbclid: fbclid || undefined,
        landingPath: window.location.pathname.slice(0, 160),
      };
      window.localStorage.setItem(ACQUISITION_KEY, JSON.stringify(next));
      if (fbclid && getCookieConsent() === "accepted") {
        setFbcCookie(fbclid);
      }
      return;
    }

    // Se ainda não há origem salva, classifica tráfego orgânico via referrer (TikTok, Instagram, Google, etc.)
    if (!window.localStorage.getItem(ACQUISITION_KEY)) {
      const ref = typeof document !== "undefined" ? document.referrer : "";
      const refOrigin = ref && !ref.includes(window.location.hostname) ? ref : "";
      const organicSource = classifyOrganicSourceFromReferrer(refOrigin);
      const next: AcquisitionParams = {
        utmSource: organicSource,
        utmMedium: organicSource === "direct" ? "none" : "organic",
        landingPath: window.location.pathname.slice(0, 160),
      };
      window.localStorage.setItem(ACQUISITION_KEY, JSON.stringify(next));
    }
  } catch {
    /* ignora erros de storage */
  }
}

function syncFbcCookieFromAcquisition() {
  const acq = getStoredAcquisition();
  if (acq?.fbclid && !readCookie("_fbc")) {
    setFbcCookie(acq.fbclid);
  }
}

export function getStoredAcquisition(): AcquisitionParams | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACQUISITION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AcquisitionParams;
  } catch {
    return null;
  }
}

export function createEventId(prefix = "evt"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackMetaEvent(opts: {
  eventName: AllowedMetaEvent;
  eventId?: string;
  isCustom?: boolean;
  customData?: {
    value?: number;
    currency?: string;
    content_name?: string;
    payment_method?: string;
    purchase_type?: string;
    is_new_acquisition?: string;
  };
  sendCapi?: boolean;
}) {
  if (typeof window === "undefined") return;
  if (getCookieConsent() !== "accepted") return;

  const eventId = opts.eventId || createEventId(opts.eventName.toLowerCase());

  if (typeof window.fbq === "function") {
    const method = opts.isCustom ? "trackCustom" : "track";
    if (opts.customData) {
      window.fbq(method, opts.eventName, opts.customData, { eventID: eventId });
    } else {
      window.fbq(method, opts.eventName, {}, { eventID: eventId });
    }
  }

  if (opts.sendCapi !== false) {
    const payload = {
      eventName: opts.eventName,
      eventId,
      sourceUrl: window.location.href,
      fbp: readCookie("_fbp") || undefined,
      fbc: readCookie("_fbc") || undefined,
      customData: opts.customData,
    };
    void fetch("/api/tracking/meta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }
}

export function hasFiredOnce(key: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function markFiredOnce(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    /* ignora */
  }
}
