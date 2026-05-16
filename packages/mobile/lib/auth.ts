/**
 * Lightweight auth client for React Native / Expo Web.
 * Talks directly to better-auth REST endpoints — no SDK needed.
 * Session token stored in AsyncStorage, sent as Bearer on every request.
 */
import { useState, useEffect, useRef } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import { storage } from "./storage";

// ---- BASE URL ----
// Priority: app.json extra.apiUrl → EXPO_PUBLIC_API_URL → window.origin (web only)
// NEVER falls back to localhost — that's unreachable on physical devices.
function getBase(): string {
  // 1. app.json extra.apiUrl (set at build time, works on all platforms)
  const extraUrl = (Constants.expoConfig?.extra?.apiUrl as string | undefined ?? "").replace(/\/$/, "");
  if (extraUrl) return extraUrl + "/api/auth";

  // 2. Expo public env var
  const envUrl = (process.env.EXPO_PUBLIC_API_URL as string | undefined ?? "").replace(/\/$/, "");
  if (envUrl) return envUrl + "/api/auth";

  // 3. Web only — use current window origin (relative path)
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin + "/api/auth";
  }

  // 4. Should never reach here in production — log a warning
  console.warn("[Penny Auth] No API URL configured! Set extra.apiUrl in app.json.");
  return "/api/auth";
}

const SESSION_KEY = "penny_session_token";

// ---- types ----
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  id: string;
  userId: string;
  expiresAt: string;
  token: string;
}

export interface SessionData {
  user: AuthUser;
  session: AuthSession;
}

// ---- in-memory token + listeners ----
let _token: string | null = null;
let _initialized = false;
let _sessionListeners: Array<(s: SessionData | null) => void> = [];

function notifyListeners(s: SessionData | null) {
  _sessionListeners.forEach((fn) => fn(s));
}

async function ensureTokenLoaded() {
  if (!_initialized) {
    _token = await storage.get(SESSION_KEY);
    _initialized = true;
  }
}

async function saveToken(t: string | null) {
  _token = t;
  _initialized = true;
  if (t) {
    await storage.set(SESSION_KEY, t);
  } else {
    await storage.remove(SESSION_KEY);
  }
}

// ---- fetch helper ----
async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  await ensureTokenLoaded();

  const BASE = getBase();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> ?? {}),
  };
  if (_token) {
    headers["Authorization"] = `Bearer ${_token}`;
  }

  // On native (React Native / Android / iOS), the fetch API sends no Origin header.
  // better-auth's CSRF check fires when cookies are present and rejects null Origin.
  // Fix: always inject a fake Origin on native, and omit credentials (we use Bearer tokens).
  //
  // IMPORTANT: Use Platform.OS !== "web" — NOT typeof window check.
  // On Android (Hermes engine), `window` exists but has no `location`, so the
  // typeof check incorrectly skips injection.
  const isNative = Platform.OS !== "web";
  if (isNative) {
    const serverUrl = (Constants.expoConfig?.extra?.apiUrl as string | undefined ?? "").replace(/\/$/, "");
    // Always inject Origin so better-auth's origin check passes
    headers["Origin"] = serverUrl || "https://ypzfyathjmragmry7fcp3-preview-4300.runable.site";
    // Tell server this is a mobile client — skip cookie-based CSRF
    headers["X-Mobile-Client"] = "expo";
  }

  const url = `${BASE}${path}`;
  return fetch(url, {
    ...init,
    // Native: omit credentials — cookies are useless, Bearer token handles auth.
    // Omitting also prevents stale cookies from triggering better-auth's origin check.
    // Web: include — needed for cookie-based sessions on web.
    credentials: isNative ? "omit" : "include",
    headers,
  });
}

// ---- friendly error messages ----
function friendlyError(json: any, fallback: string): string {
  const msg: string =
    json?.message ?? json?.error ?? json?.statusText ?? fallback;
  const lower = msg.toLowerCase();

  if (lower.includes("user already exists") || lower.includes("email already")) {
    return "An account with this email already exists. Try signing in.";
  }
  if (lower.includes("invalid") && (lower.includes("credentials") || lower.includes("password"))) {
    return "Incorrect email or PIN.";
  }
  if (lower.includes("invalid email") || lower.includes("email format")) {
    return "Please enter a valid email address.";
  }
  if (lower.includes("missing or null origin") || lower.includes("null origin") ||
      lower.includes("forbidden") || lower.includes("invalid origin")) {
    // CORS / origin error — server is reachable but rejected the request config.
    // This should not happen with our fix, but guard against it gracefully.
    return "Server unavailable. Please try again.";
  }
  if (lower.includes("network") || lower.includes("fetch") || lower.includes("unavailable")) {
    return "Server unavailable. Check your internet connection and try again.";
  }
  return msg || fallback;
}

// ---- network error detection ----
function isNetworkError(e: any): boolean {
  const msg = String(e?.message ?? "").toLowerCase();
  return (
    msg.includes("network request failed") ||
    msg.includes("failed to fetch") ||
    msg.includes("typeerror: failed") ||
    msg.includes("connection refused") ||
    msg.includes("econnrefused") ||
    msg.includes("timeout") ||
    msg.includes("aborted") ||
    msg.includes("network error")
  );
}

// ---- auth client ----
export const authClient = {
  signUp: {
    email: async ({
      name,
      email,
      password,
    }: {
      name: string;
      email: string;
      password: string;
    }): Promise<{ data: SessionData | null; error: { message: string } | null }> => {
      try {
        const res = await authFetch("/sign-up/email", {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        });
        let json: any = {};
        try { json = await res.json(); } catch {}
        if (!res.ok) {
          return { data: null, error: { message: friendlyError(json, "Sign up failed") } };
        }
        const token: string | null = json.token ?? json.session?.token ?? null;
        if (token) await saveToken(token);
        const sd: SessionData = {
          user: json.user,
          session: json.session ?? { token, id: "", userId: json.user?.id, expiresAt: "" },
        };
        notifyListeners(sd);
        return { data: sd, error: null };
      } catch (e: any) {
        return {
          data: null,
          error: {
            message: isNetworkError(e)
              ? "Server unavailable. Check your internet connection."
              : friendlyError({ message: e?.message }, "Something went wrong."),
          },
        };
      }
    },
  },

  signIn: {
    email: async ({
      email,
      password,
    }: {
      email: string;
      password: string;
    }): Promise<{ data: SessionData | null; error: { message: string } | null }> => {
      try {
        const res = await authFetch("/sign-in/email", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        let json: any = {};
        try { json = await res.json(); } catch {}
        if (!res.ok) {
          return { data: null, error: { message: friendlyError(json, "Sign in failed") } };
        }
        const token: string | null = json.token ?? json.session?.token ?? null;
        if (token) await saveToken(token);
        const sd: SessionData = {
          user: json.user,
          session: json.session ?? { token, id: "", userId: json.user?.id, expiresAt: "" },
        };
        notifyListeners(sd);
        return { data: sd, error: null };
      } catch (e: any) {
        return {
          data: null,
          error: {
            message: isNetworkError(e)
              ? "Server unavailable. Check your internet connection."
              : friendlyError({ message: e?.message }, "Something went wrong."),
          },
        };
      }
    },
  },

  signOut: async (): Promise<void> => {
    try {
      await authFetch("/sign-out", { method: "POST" });
    } catch {}
    await saveToken(null);
    notifyListeners(null);
  },

  getSession: async (): Promise<SessionData | null> => {
    try {
      await ensureTokenLoaded();
      if (!_token) return null;
      const res = await authFetch("/get-session");
      if (!res.ok) {
        // Token invalid/expired — clear it
        await saveToken(null);
        return null;
      }
      let json: any = {};
      try { json = await res.json(); } catch {}
      if (!json?.user) return null;
      // Refresh stored token if server returned a new one
      const serverToken: string | null = json.token ?? json.session?.token ?? null;
      if (serverToken && serverToken !== _token) await saveToken(serverToken);
      return {
        user: json.user,
        session: json.session ?? { token: _token!, id: "", userId: json.user.id, expiresAt: "" },
      };
    } catch {
      // Network error — don't clear the token, user might just be offline
      // Return null so the gate shows auth screen, but token is preserved
      return null;
    }
  },

  updateUser: async (data: { name?: string }): Promise<void> => {
    const res = await authFetch("/update-user", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      let json: any = {};
      try { json = await res.json(); } catch {}
      throw new Error(friendlyError(json, "Failed to update profile"));
    }
  },

  useSession: (): { data: SessionData | null; isPending: boolean; refetch: () => Promise<void> } => {
    const [data, setData] = useState<SessionData | null>(null);
    const [isPending, setIsPending] = useState(true);
    const mounted = useRef(true);

    async function refresh() {
      const sd = await authClient.getSession();
      if (mounted.current) {
        setData(sd);
        setIsPending(false);
      }
    }

    useEffect(() => {
      mounted.current = true;
      refresh();

      const listener = (s: SessionData | null) => {
        if (mounted.current) {
          setData(s);
          setIsPending(false);
        }
      };
      _sessionListeners.push(listener);
      return () => {
        mounted.current = false;
        _sessionListeners = _sessionListeners.filter((l) => l !== listener);
      };
    }, []);

    return { data, isPending, refetch: refresh };
  },

  $Infer: {} as { Session: SessionData },
};

export type Session = SessionData;
