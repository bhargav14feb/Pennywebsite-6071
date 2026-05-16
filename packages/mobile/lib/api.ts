import { hc } from "hono/client";
import { Platform } from "react-native";
import Constants from "expo-constants";
import type { AppType } from "@template/web";
import { storage } from "./storage";

const SESSION_KEY = "penny_session_token";

/**
 * Resolve the API base URL.
 * Priority: app.json extra.apiUrl → EXPO_PUBLIC_API_URL → window.origin (web only)
 * NEVER falls back to localhost — unreachable on physical Android devices.
 */
function resolveBaseUrl(): string {
  // 1. app.json extra.apiUrl (set at build time — works on all platforms including APK)
  const extraUrl = (Constants.expoConfig?.extra?.apiUrl as string | undefined ?? "").replace(/\/$/, "");
  if (extraUrl) return extraUrl;

  // 2. Expo public env var
  const envUrl = (process.env.EXPO_PUBLIC_API_URL as string | undefined ?? "").replace(/\/$/, "");
  if (envUrl) return envUrl;

  // 3. Web only — use current origin (NOT typeof window check — Hermes has window but no location)
  if (Platform.OS === "web" && typeof window !== "undefined" && window?.location?.origin) {
    return "";
  }

  // 4. Hard fallback — never localhost
  console.warn("[Penny API] No API URL configured. Set extra.apiUrl in app.json.");
  return "https://ypzfyathjmragmry7fcp3-preview-4300.runable.site";
}

export const baseUrl = resolveBaseUrl();

// Native detection — Platform.OS is reliable on Hermes/Android unlike typeof window
const isNative = Platform.OS !== "web";

const client = hc<AppType>(baseUrl || "/", {
  fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
    const token = await storage.get(SESSION_KEY);
    const headers: Record<string, string> = {
      ...(init?.headers as Record<string, string>),
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    // Native: inject Origin + mobile marker, omit cookies (Bearer handles auth)
    // Same fix as auth.ts — prevents CORS/origin rejection on Android
    if (isNative) {
      headers["Origin"] = baseUrl;
      headers["X-Mobile-Client"] = "expo";
    }
    return fetch(input, {
      ...init,
      credentials: isNative ? "omit" : "include",
      headers,
    });
  },
});

export const api = client.api;
