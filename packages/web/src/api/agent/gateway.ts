import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGateway } from "ai";

/**
 * Get the best available AI model — called per-request so env is always fresh.
 * Priority: GEMINI_API_KEY (direct) → Runable AI gateway (fallback)
 */
export function getModel(variant: "flash" | "pro" = "flash") {
  const geminiKey = process.env.GEMINI_API_KEY;
  const gatewayUrl = process.env.AI_GATEWAY_BASE_URL;
  const gatewayKey = process.env.AI_GATEWAY_API_KEY;

  if (geminiKey) {
    console.log(`[gateway] Using Gemini direct — key: ${geminiKey.slice(0, 8)}...`);
    const google = createGoogleGenerativeAI({ apiKey: geminiKey });
    if (variant === "pro") return google("gemini-1.5-pro-latest");
    return google("gemini-2.5-flash");
  }

  if (!gatewayUrl || !gatewayKey) {
    throw new Error(
      "No AI provider configured. Set GEMINI_API_KEY or AI_GATEWAY_BASE_URL + AI_GATEWAY_API_KEY in .env"
    );
  }

  console.log(`[gateway] Using Runable gateway — ${gatewayUrl}`);
  const gw = createGateway({ baseURL: gatewayUrl, apiKey: gatewayKey });
  if (variant === "pro") return gw("google/gemini-2.5-pro");
  return gw("google/gemini-2.5-flash");
}
