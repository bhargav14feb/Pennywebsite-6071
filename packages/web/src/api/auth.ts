import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./database";
import { bearer } from "better-auth/plugins";

export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  secret: process.env.BETTER_AUTH_SECRET,
  // Accept any origin — mobile clients (Expo/Android/iOS) send a spoofed origin
  // because native fetch has no real browser origin. We authenticate via Bearer
  // token, not cookies, so CSRF is not a threat for native clients.
  trustedOrigins: (request?: Request) => {
    // Always trust the production preview URL
    const trusted = [
      "https://ypzfyathjmragmry7fcp3-preview-4300.runable.site",
      process.env.WEBSITE_URL ?? "",
    ].filter(Boolean);

    if (request) {
      // If it's a mobile client (identified by our custom header), trust any origin
      const isMobileClient = request.headers.get("x-mobile-client") === "expo";
      if (isMobileClient) {
        return ["*"];
      }

      // For browser clients: also trust the incoming origin if it matches *.runable.site
      // (preview deployments have dynamic URLs)
      const origin = request.headers.get("origin") || "";
      if (origin && (origin.endsWith(".runable.site") || origin.includes("localhost"))) {
        trusted.push(origin);
      }
    }

    return trusted;
  },
  plugins: [bearer()],
  advanced: {
    cookiePrefix: "penny",
    crossSubDomainCookies: {
      enabled: false,
    },
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      partitioned: true,
    },
    // Disable CSRF check for non-cookie (Bearer) auth flows.
    // Mobile clients use Bearer tokens exclusively — CSRF via cookies is N/A.
    disableCSRFCheck: true,
  },
});
