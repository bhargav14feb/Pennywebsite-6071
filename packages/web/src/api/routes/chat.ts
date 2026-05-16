import { Hono } from "hono";
import { createAgentUIStreamResponse, generateText } from "ai";
import type { AppVariables } from "../types";
import { requireAuth, authMiddleware } from "../middleware/auth";
import { buildPennyAgent } from "../agent";
import { getModel } from "../agent/gateway";

// ── Error classifier ────────────────────────────────────────────────────
function classifyAIError(err: any): { status: number; message: string } {
  const msg: string = err?.message ?? err?.responseBody ?? String(err) ?? "";
  const body = typeof err?.responseBody === "string" ? err.responseBody : "";

  if (msg.includes("API_KEY_INVALID") || msg.includes("API key not valid") || body.includes("API_KEY_INVALID")) {
    return { status: 401, message: "Invalid Gemini API key. Check your GEMINI_API_KEY in .env" };
  }
  if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota") || msg.includes("429") || err?.statusCode === 429) {
    return { status: 429, message: "Gemini quota exceeded. Free tier limit reached — upgrade at aistudio.google.com or the Runable gateway will be used." };
  }
  if (msg.includes("NOT_FOUND") || err?.statusCode === 404) {
    return { status: 404, message: `AI model not found: ${msg.slice(0, 120)}` };
  }
  if (msg.includes("UNAVAILABLE") || msg.includes("503") || err?.statusCode === 503) {
    return { status: 503, message: "AI service temporarily unavailable. Try again in a moment." };
  }
  if (msg.includes("fetch") || msg.includes("network") || msg.includes("ECONNREFUSED")) {
    return { status: 502, message: "Network error reaching AI service. Check your connection." };
  }
  if (msg.includes("timeout") || msg.includes("ETIMEDOUT")) {
    return { status: 504, message: "AI request timed out. Try again." };
  }
  return { status: 500, message: msg.slice(0, 200) || "AI agent failed" };
}

export const chat = new Hono<{ Variables: AppVariables }>()
  .use("*", authMiddleware)

  // ── Main streaming chat endpoint ────────────────────────────────────
  .post("/messages", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json().catch(() => ({}));
    const { messages } = body;

    if (!messages || !Array.isArray(messages)) {
      return c.json({ error: "messages array required" }, 400);
    }

    const lastMsg = messages.at(-1);
    const lastContent = typeof lastMsg?.content === "string" ? lastMsg.content : (lastMsg?.parts?.[0]?.text ?? "");
    console.log(`[chat] user=${user.id} msgs=${messages.length} last="${String(lastContent).slice(0, 60)}"`);

    try {
      // Filter assistant message parts to only include types the ai SDK can handle.
      // Parts with undefined/null type crash isDataUIPart() / isStaticToolUIPart() on multi-turn.
      const VALID_PART_TYPES = new Set(["text", "reasoning", "file", "step-start", "dynamic-tool"]);
      function safeParts(parts: any[]): any[] {
        return (parts ?? []).filter((p: any) => {
          if (!p || typeof p.type !== "string") return false;
          return VALID_PART_TYPES.has(p.type) || p.type.startsWith("tool-") || p.type.startsWith("data-");
        });
      }

      // Normalize to UIMessage format (ai SDK v6 requires `id` + `parts` array)
      // IMPORTANT: spread m first, then override id/parts so undefined values don't win
      const uiMessages = messages.map((m: any, i: number) => {
        const id: string = typeof m.id === "string" && m.id ? m.id : `msg-${i}-${Date.now()}`;
        const content: string = typeof m.content === "string" ? m.content : "";
        const rawParts = Array.isArray(m.parts) && m.parts.length > 0
          ? m.parts
          : [{ type: "text", text: content }];
        // For assistant messages, strip any parts with invalid/undefined type
        const parts = m.role === "assistant" ? safeParts(rawParts) : rawParts;
        return { ...m, id, content, parts };
      });

      const agent = buildPennyAgent(user.id);
      const response = createAgentUIStreamResponse({ agent, uiMessages });
      console.log(`[chat] streaming response started`);
      return response;
    } catch (err: any) {
      const { status, message } = classifyAIError(err);
      console.error(`[chat] error ${status}:`, message, "\nFull error:", err?.responseBody ?? err?.message);
      return c.json({ error: message }, status as any);
    }
  })

  // ── Test endpoint: no auth, direct Gemini call ──────────────────────
  .post("/test-ai", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const message = body?.message ?? "Say hi in 3 words";

    console.log(`[test-ai] Testing AI with: "${message}"`);
    console.log(`[test-ai] GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? "SET (" + process.env.GEMINI_API_KEY.slice(0,8) + "...)" : "NOT SET — using Runable gateway"}`);
    console.log(`[test-ai] AI_GATEWAY_BASE_URL: ${process.env.AI_GATEWAY_BASE_URL ?? "NOT SET"}`);

    try {
      const model = getModel("flash");
      console.log(`[test-ai] Model: ${model.modelId}`);

      const result = await generateText({ model, prompt: message });

      console.log(`[test-ai] SUCCESS: "${result.text.slice(0, 100)}"`);
      return c.json({
        success: true,
        model: model.modelId,
        using: process.env.GEMINI_API_KEY ? "gemini-direct" : "runable-gateway",
        response: result.text,
        usage: result.usage,
      });
    } catch (err: any) {
      const { status, message: errMsg } = classifyAIError(err);
      console.error(`[test-ai] FAILED ${status}:`, errMsg);
      return c.json({
        success: false,
        error: errMsg,
        details: err?.responseBody?.slice?.(0, 500) ?? err?.message,
        using: process.env.GEMINI_API_KEY ? "gemini-direct" : "runable-gateway",
        GEMINI_API_KEY_set: !!process.env.GEMINI_API_KEY,
        AI_GATEWAY_set: !!process.env.AI_GATEWAY_BASE_URL,
      }, status as any);
    }
  });
