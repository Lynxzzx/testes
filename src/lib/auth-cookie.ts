export const USE_SECURE_COOKIES =
  process.env.VERCEL === "1" ||
  (process.env.NODE_ENV === "production" &&
    !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(process.env.NEXTAUTH_URL || ""));

export const SESSION_COOKIE_NAME = USE_SECURE_COOKIES
  ? "__Secure-next-auth.session-token"
  : "next-auth.session-token";
