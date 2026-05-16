import { useState, useRef, useEffect, useCallback } from "react";
import { useChat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";

const QUICK_PROMPTS = [
  "How am I doing this month?",
  "What can I cut back on?",
  "Show my top expenses",
  "Any unusual spending?",
];

function PennyMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="var(--accent)"/>
      <rect x="8.5" y="7" width="3" height="14" rx="1.5" fill="var(--bg)"/>
      <path d="M11.5 7 H16 C18.2 7 20 8.8 20 11 C20 13.2 18.2 15 16 15 H11.5 Z" fill="var(--bg)"/>
    </svg>
  );
}

function TypingIndicator() {
  return (
    <div className="ai-msg assistant">
      <div className="ai-msg-avatar">
        <PennyMark size={12} />
      </div>
      <div className="ai-msg-bubble" style={{ padding: "8px 14px" }}>
        <div className="ai-typing">
          <span /><span /><span />
        </div>
      </div>
    </div>
  );
}

function safeStr(val: any): string {
  if (typeof val === "string") return val;
  if (val == null) return "";
  return JSON.stringify(val);
}

function renderContent(text: any) {
  return safeStr(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code style="background:var(--surface-3);padding:1px 4px;border-radius:4px;font-size:0.9em">$1</code>')
    .replace(/(₹[\d,]+)/g, '<span style="color:var(--accent);font-weight:600">$1</span>');
}

export function PennyAIPanel() {
  const qc = useQueryClient();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { messages, sendMessage, status } = useChat({
    transport: {
      async sendMessages({ messages: msgs, abortSignal }: any) {
        const res = await fetch("/api/chat/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          signal: abortSignal,
          body: JSON.stringify({ messages: msgs }),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(errText || `HTTP ${res.status}`);
        }

        // Web has real ReadableStream — stream directly
        if (res.body) return res.body;

        // Fallback: parse SSE manually
        const text = await res.text();
        const chunks: any[] = [];
        for (const line of text.split("\n")) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr || jsonStr === "[DONE]") continue;
          try { chunks.push(JSON.parse(jsonStr)); } catch { /* skip */ }
        }
        return new ReadableStream({
          start(c) {
            for (const chunk of chunks) c.enqueue(chunk);
            c.close();
          },
        });
      },
      async reconnectToStream() { return null; },
    } as any,
    onFinish: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
      qc.invalidateQueries({ queryKey: ["insights"] });
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, isLoading]);

  function submit() {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    sendMessage({ text });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 100) + "px";
  }, [input]);

  return (
    <aside className="penny-ai-panel">
      {/* Header */}
      <div className="ai-panel-header">
        <div className="ai-panel-header-title">
          <div style={{
            width: 30, height: 30, borderRadius: 9,
            background: "var(--accent-light)",
            border: "1px solid var(--border-accent)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <PennyMark size={16} />
          </div>
          <div>
            <div className="ai-panel-title">Penny AI</div>
            <div className="ai-panel-subtitle">Financial companion</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{
            width: 6, height: 6, borderRadius: "50%",
            background: isLoading ? "var(--orange)" : "var(--accent)",
            boxShadow: `0 0 6px ${isLoading ? "var(--orange-light)" : "var(--accent-glow)"}`,
            transition: "background 0.3s",
          }} />
          <span style={{ fontSize: 10, color: "var(--text-3)", letterSpacing: "0.04em", textTransform: "uppercase" }}>
            {isLoading ? "thinking" : "online"}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="ai-messages">
        {messages.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Welcome */}
            <div className="ai-msg assistant">
              <div className="ai-msg-avatar">
                <PennyMark size={12} />
              </div>
              <div className="ai-msg-bubble">
                Hey! I'm Penny 👋 Ask me anything about your spending, savings, or goals.
              </div>
            </div>
            {/* Quick prompts */}
            <div style={{ paddingLeft: 30, display: "flex", flexDirection: "column", gap: 5 }}>
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  className="ai-chip"
                  style={{ textAlign: "left", borderRadius: 9 }}
                  onClick={() => { setInput(""); sendMessage({ text: p }); }}
                  disabled={isLoading}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg: any) => {
            const role: string = msg?.role || "user";
            const content: string = safeStr(
              msg?.content ||
              msg?.parts?.filter((p: any) => p?.type === "text")
                        ?.map((p: any) => safeStr(p?.text))
                        ?.join("") ||
              ""
            );
            return (
              <div key={msg.id} className={`ai-msg ${role}`}>
                {role === "assistant" && (
                  <div className="ai-msg-avatar">
                    <PennyMark size={12} />
                  </div>
                )}
                <div
                  className="ai-msg-bubble"
                  dangerouslySetInnerHTML={{ __html: renderContent(content) }}
                />
              </div>
            );
          })
        )}

        {isLoading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick chips (after first message) */}
      {messages.length > 0 && (
        <div className="ai-quick-chips">
          {QUICK_PROMPTS.slice(0, 3).map((p) => (
            <button
              key={p}
              className="ai-chip"
              onClick={() => { setInput(""); sendMessage({ text: p }); }}
              disabled={isLoading}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="ai-panel-input-area">
        <div className="ai-input-row">
          <textarea
            ref={textareaRef}
            className="ai-input"
            placeholder="Ask Penny anything…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isLoading}
          />
          <button
            className="ai-send-btn"
            onClick={submit}
            disabled={!input.trim() || isLoading}
            title="Send (Enter)"
          >
            {isLoading ? (
              <div className="spinner" style={{ width: 11, height: 11, borderWidth: 1.5, borderColor: "rgba(11,15,12,0.3)", borderTopColor: "var(--bg)" }} />
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            )}
          </button>
        </div>
        <div style={{ textAlign: "center", marginTop: 7 }}>
          <span style={{ fontSize: 10, color: "var(--text-4)", letterSpacing: "0.02em" }}>
            Shift+Enter for new line
          </span>
        </div>
      </div>
    </aside>
  );
}
