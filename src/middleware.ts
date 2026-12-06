import { withAuth } from "next-auth/middleware";
import { SESSION_COOKIE_NAME } from "@/lib/auth-cookie";

const AUTH_SECRET =
  process.env.NEXTAUTH_SECRET ||
  process.env.AUTH_SECRET ||
  "propostaai-prod-fallback-secret-configure-nextauth-secret";

export default withAuth({
  pages: { signIn: "/login" },
  secret: AUTH_SECRET,
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE_NAME,
    },
  },
});

export const config = {
  matcher: ["/dashboard/:path*", "/onboarding"],
};
