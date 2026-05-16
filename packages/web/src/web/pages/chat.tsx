import { useState, useRef, useEffect, useCallback, Component, type ReactNode } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { authClient } from "../lib/auth";

const SUGGESTED_PROMPTS = [
  { icon: "📊", text: "How am I doing this month?" },
  { icon: "💸", text: "Where am I overspending?" },
  { icon: "🎯", text: "How close am I to my goals?" },
  { icon: "📦", text: "List all my subscriptions" },
  { icon: "🧠", text: "What do you remember about me?" },
  { icon: "💡", text: "Give me 3 ways to save more" },
];

function PennyMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="var(--accent)" />
      <rect x="8.5" y="7" width="3" height="14" rx="1.5" fill="var(--bg)" />
      <path d="M11.5 7 H16 C18.2 7 20 8.8 20 11 C20 13.2 18.2 15 16 15 H11.5 Z" fill="var(--bg)" />
    </svg>
  );
}

function TypingDots() {
  return (
    <div className="ai-typing">
      <span /><span /><span />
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
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`(.*?)`/g, '<code style="background:var(--surface-3);padding:2px 6px;border-radius:4px;font-size:0.88em;font-family:monospace">$1</code>')
    .replace(/(₹[\d,]+)/g, '<span style="color:var(--accent);font-weight:600">$1</span>')
    .replace(/\n/g, "<br/>");
}

// ── Error boundary ──────────────────────────────────────────────────────
class ChatErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  constructor(props: any) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(err: any) {
    return { error: String(err?.message ?? err ?? "Unknown error") };
  }
  componentDidCatch(err: any) {
    console.error("[ChatPage] Error boundary caught:", err);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", height: "100%", gap: 12, padding: 24,
        }}>
          <div style={{
            padding: "14px 18px", background: "var(--red-light)",
            border: "1px solid var(--red)", borderRadius: 12,
            color: "var(--red)", fontSize: 13, maxWidth: 480, textAlign: "center",
          }}>
            <strong>Chat error</strong><br />{this.state.error}
          </div>
          <button
            onClick={() => this.setState({ error: null })}
            style={{
              padding: "8px 18px", borderRadius: 8, border: "1px solid var(--border)",
              background: "var(--surface)", color: "var(--text-1)", cursor: "pointer", fontSize: 13,
            }}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function ChatPageInner() {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const qc = useQueryClient();
  const [inputVal, setInputVal] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [memoriesCount, setMemoriesCount] = useState<number | null>(null);

  // Get memory count
  useEffect(() => {
    fetch("/api/memories", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setMemoriesCount(d.count ?? 0))
      .catch(() => {});
  }, []);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat/messages",
      credentials: "include",
    }),
    onFinish: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["goals"] });
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
      qc.invalidateQueries({ queryKey: ["memories"] });
      // Refresh memory count
      fetch("/api/memories", { credentials: "include" })
        .then((r) => r.json())
        .then((d) => setMemoriesCount(d.count ?? 0))
        .catch(() => {});
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 140) + "px";
  }, [inputVal]);

  function submit(text?: string) {
    const t = (text ?? inputVal).trim();
    if (!t || isLoading) return;
    setInputVal("");
    sendMessage({ text: t });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  const firstName = user?.name?.split(" ")[0] || "there";

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      height: "100%",
      background: "var(--bg)",
      position: "relative",
    }}>
      {/* Header */}
      <div style={{
        padding: "16px 28px",
        borderBottom: "1px solid var(--border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 0,
        background: "var(--bg)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "var(--accent-light)",
            border: "1px solid var(--border-accent)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <PennyMark size={18} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.02em" }}>
              Penny AI
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div style={{
                width: 5, height: 5, borderRadius: "50%",
                background: isLoading ? "var(--orange)" : "var(--accent)",
                boxShadow: `0 0 5px ${isLoading ? "var(--orange)" : "var(--accent)"}`,
                transition: "all 0.3s",
              }} />
              <span style={{ fontSize: 11, color: "var(--text-3)", letterSpacing: "0.03em" }}>
                {isLoading ? "Penny is thinking…" : "Financial companion · online"}
              </span>
            </div>
          </div>
        </div>

        {/* Memory indicator */}
        {memoriesCount !== null && (
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "5px 12px",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 20,
            fontSize: 11.5,
            color: "var(--text-2)",
          }}>
            <span>🧠</span>
            <span>{memoriesCount} memories</span>
          </div>
        )}
      </div>

      {/* Messages area */}
      <div style={{
        flex: 1,
        overflowY: "auto",
        padding: "24px 0",
        display: "flex",
        flexDirection: "column",
      }}>
        <div style={{ maxWidth: 720, width: "100%", margin: "0 auto", padding: "0 24px" }}>

          {/* Empty state */}
          {messages.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* Welcome */}
              <div style={{
                textAlign: "center",
                padding: "40px 20px 36px",
              }}>
                <div style={{
                  width: 60, height: 60,
                  borderRadius: 18,
                  background: "var(--accent-light)",
                  border: "1px solid var(--border-accent)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 16px",
                }}>
                  <PennyMark size={28} />
                </div>
                <h2 style={{
                  fontSize: 22, fontWeight: 700,
                  color: "var(--text-1)", letterSpacing: "-0.03em",
                  marginBottom: 8,
                }}>
                  Hey {firstName} 👋
                </h2>
                <p style={{
                  fontSize: 14, color: "var(--text-2)",
                  lineHeight: 1.6, maxWidth: 380, margin: "0 auto",
                }}>
                  I'm Penny — your AI financial companion. Log expenses, track goals, analyze spending, or just ask me anything about your money.
                </p>
              </div>

              {/* Suggested prompts grid */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: 8,
                marginBottom: 32,
              }}>
                {SUGGESTED_PROMPTS.map((p, i) => (
                  <motion.button
                    key={p.text}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.06 }}
                    onClick={() => submit(p.text)}
                    disabled={isLoading}
                    style={{
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      padding: "12px 14px",
                      textAlign: "left",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      transition: "all 0.15s",
                      color: "var(--text-1)",
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--border-accent)";
                      (e.currentTarget as HTMLElement).style.background = "var(--surface-hover)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                      (e.currentTarget as HTMLElement).style.background = "var(--surface)";
                    }}
                  >
                    <span style={{ fontSize: 16 }}>{p.icon}</span>
                    <span style={{ fontSize: 13, letterSpacing: "-0.01em", lineHeight: 1.4 }}>{p.text}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Chat messages */}
          {messages.map((msg: any, i: number) => {
            const role: string = msg?.role || "user";
            const content: string = safeStr(
              msg?.content ||
              msg?.parts?.filter((p: any) => p?.type === "text")
                        ?.map((p: any) => safeStr(p?.text))
                        ?.join("") ||
              ""
            );
            if (!content.trim()) return null;

            return (
              <motion.div
                key={msg.id || i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                style={{
                  display: "flex",
                  gap: 12,
                  marginBottom: 20,
                  flexDirection: role === "user" ? "row-reverse" : "row",
                  alignItems: "flex-start",
                }}
              >
                {/* Avatar */}
                {role === "assistant" && (
                  <div style={{
                    width: 30, height: 30,
                    borderRadius: 9,
                    background: "var(--accent-light)",
                    border: "1px solid var(--border-accent)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0, marginTop: 2,
                  }}>
                    <PennyMark size={14} />
                  </div>
                )}
                {role === "user" && (
                  <div style={{
                    width: 30, height: 30,
                    borderRadius: "50%",
                    background: "var(--surface-3)",
                    border: "1px solid var(--border)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0, marginTop: 2,
                    fontSize: 13, fontWeight: 600, color: "var(--text-2)",
                  }}>
                    {user?.name?.[0]?.toUpperCase() || "U"}
                  </div>
                )}

                {/* Bubble */}
                <div style={{
                  maxWidth: "75%",
                  padding: "10px 16px",
                  borderRadius: role === "user" ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
                  background: role === "user" ? "var(--accent)" : "var(--surface)",
                  border: role === "user" ? "none" : "1px solid var(--border)",
                  color: role === "user" ? "var(--bg)" : "var(--text-1)",
                  fontSize: 13.5,
                  lineHeight: 1.6,
                  letterSpacing: "-0.01em",
                }}>
                  {role === "assistant" ? (
                    <span dangerouslySetInnerHTML={{ __html: renderContent(content) }} />
                  ) : (
                    content
                  )}
                </div>
              </motion.div>
            );
          })}

          {/* Typing indicator */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "flex-start" }}
            >
              <div style={{
                width: 30, height: 30,
                borderRadius: 9,
                background: "var(--accent-light)",
                border: "1px solid var(--border-accent)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <PennyMark size={14} />
              </div>
              <div style={{
                padding: "10px 16px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "4px 16px 16px 16px",
              }}>
                <TypingDots />
              </div>
            </motion.div>
          )}

          {/* Error */}
          {error && (
            <div style={{
              padding: "10px 14px",
              background: "var(--red-light)",
              border: "1px solid var(--red)",
              borderRadius: 10,
              fontSize: 13,
              color: "var(--red)",
              marginBottom: 16,
            }}>
              {error.message || "Something went wrong. Try again."}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input area */}
      <div style={{
        borderTop: "1px solid var(--border)",
        padding: "16px 24px 20px",
        background: "var(--bg)",
        flexShrink: 0,
      }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          {/* Quick chips after first message */}
          {messages.length > 0 && (
            <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
              {SUGGESTED_PROMPTS.slice(0, 4).map((p) => (
                <button
                  key={p.text}
                  className="ai-chip"
                  onClick={() => submit(p.text)}
                  disabled={isLoading}
                  style={{ fontSize: 11.5 }}
                >
                  {p.icon} {p.text}
                </button>
              ))}
            </div>
          )}

          <div style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-end",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: "8px 10px 8px 16px",
            transition: "border-color 0.15s",
          }}
            onFocusCapture={e => (e.currentTarget.style.borderColor = "var(--border-accent)")}
            onBlurCapture={e => (e.currentTarget.style.borderColor = "var(--border)")}
          >
            <textarea
              ref={textareaRef}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Penny anything… or just say what you spent"
              rows={1}
              disabled={isLoading}
              style={{
                flex: 1,
                background: "none",
                border: "none",
                outline: "none",
                color: "var(--text-1)",
                fontSize: 14,
                resize: "none",
                lineHeight: 1.5,
                padding: "4px 0",
                fontFamily: "var(--font)",
                letterSpacing: "-0.01em",
              }}
            />
            <button
              onClick={() => submit()}
              disabled={!inputVal.trim() || isLoading}
              style={{
                width: 34, height: 34,
                borderRadius: 9,
                border: "none",
                background: inputVal.trim() && !isLoading ? "var(--accent)" : "var(--surface-3)",
                color: inputVal.trim() && !isLoading ? "var(--bg)" : "var(--text-4)",
                cursor: inputVal.trim() && !isLoading ? "pointer" : "default",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
                transition: "all 0.15s",
              }}
              title="Send (Enter)"
            >
              {isLoading ? (
                <div style={{
                  width: 12, height: 12,
                  border: "1.5px solid var(--text-4)",
                  borderTopColor: "var(--text-2)",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }} />
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              )}
            </button>
          </div>
          <div style={{ textAlign: "center", marginTop: 8, fontSize: 11, color: "var(--text-4)" }}>
            Shift+Enter for new line · Penny stores data in your account
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <ChatErrorBoundary>
      <ChatPageInner />
    </ChatErrorBoundary>
  );
}
