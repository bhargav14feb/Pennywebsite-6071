import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const FAQS = [
  {
    q: "What is Penny?",
    a: "Penny is an AI-powered personal finance companion. It helps you track expenses, manage subscriptions, set savings goals, and get intelligent insights about your spending — all in one place.",
  },
  {
    q: "How does Penny AI work?",
    a: "Penny uses advanced large language models (LLMs) to understand your financial data. You can tell Penny what you spent in natural language (e.g., 'I spent ₹500 on lunch'), and it logs the transaction automatically. It also provides personalized insights based on your spending patterns.",
  },
  {
    q: "Is my financial data secure?",
    a: "Yes. Your data is stored securely with encryption at rest and in transit. Penny never shares your personal financial data with third parties. You own your data and can delete it at any time from your account settings.",
  },
  {
    q: "How do I log a transaction?",
    a: "You can log transactions in 3 ways: (1) Chat with Penny AI — just say 'I spent ₹200 on coffee', (2) Use the Quick Add bar on the Transactions page — type 'coffee 200', (3) Click '+' to open the full transaction form with category, date, and description fields.",
  },
  {
    q: "What currencies does Penny support?",
    a: "Penny is currently optimized for Indian Rupees (₹). Support for other currencies is on our roadmap.",
  },
  {
    q: "Can Penny connect to my bank?",
    a: "Not yet. Currently, you manually log transactions or tell Penny AI what you've spent. Automatic bank sync via Account Aggregator (AA) is planned for a future update.",
  },
  {
    q: "How does the Memories feature work?",
    a: "Penny's Memory stores context about you — your income, goals, preferences, and habits — learned from your conversations. This makes every chat more personalized. You can view, edit, pin, or delete any memory from the Memories page.",
  },
  {
    q: "Can I delete my account?",
    a: "Yes. Go to Profile → Account → Delete Account. This will permanently erase all your data including transactions, goals, subscriptions, and memories. This action cannot be undone.",
  },
  {
    q: "Is Penny free?",
    a: "Penny is currently in early access. Core features are free. Premium AI features may require a subscription in the future. We'll always offer a free tier.",
  },
  {
    q: "How do I contact support?",
    a: "Reach out via chat (bottom right) or email us at support@penny.finance. We typically respond within 24 hours on business days.",
  },
];

function FAQItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.28 }}
      style={{
        background: "var(--surface)",
        border: `1px solid ${open ? "var(--border-accent)" : "var(--border)"}`,
        borderRadius: 12,
        overflow: "hidden",
        transition: "border-color 0.2s",
        marginBottom: 8,
      }}
    >
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "16px 18px",
          background: "none",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
          color: "var(--text-1)",
          fontFamily: "var(--font)",
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 500, letterSpacing: "-0.015em", lineHeight: 1.4 }}>
          {q}
        </span>
        <div style={{
          width: 22, height: 22, borderRadius: "50%",
          background: open ? "var(--accent-light)" : "var(--surface-2)",
          border: `1px solid ${open ? "var(--border-accent)" : "var(--border)"}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, transition: "all 0.2s",
        }}>
          <svg
            width="10" height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke={open ? "var(--accent)" : "var(--text-3)"}
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.25s" }}
          >
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            style={{ overflow: "hidden" }}
          >
            <div style={{
              padding: "0 18px 18px",
              fontSize: 13.5,
              color: "var(--text-2)",
              lineHeight: 1.65,
              letterSpacing: "-0.005em",
              borderTop: "1px solid var(--border)",
              paddingTop: 14,
            }}>
              {a}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function FAQPage() {
  return (
    <div className="page-content page-enter" style={{ maxWidth: 720 }}>
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "var(--accent-light)",
            border: "1px solid var(--border-accent)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 17,
          }}>
            ❓
          </div>
          <h1 className="page-title">Frequently Asked Questions</h1>
        </div>
        <p className="page-subtitle">Everything you need to know about Penny</p>
      </div>

      <div>
        {FAQS.map((faq, i) => (
          <FAQItem key={faq.q} q={faq.q} a={faq.a} index={i} />
        ))}
      </div>

      {/* Contact CTA */}
      <div style={{
        marginTop: 32,
        padding: "20px 24px",
        background: "var(--accent-pale)",
        border: "1px solid var(--border-accent)",
        borderRadius: 14,
        display: "flex",
        alignItems: "center",
        gap: 16,
        justifyContent: "space-between",
        flexWrap: "wrap",
      }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-1)", letterSpacing: "-0.015em", marginBottom: 4 }}>
            Still have questions?
          </div>
          <div style={{ fontSize: 13, color: "var(--text-2)" }}>
            Chat with Penny AI or email us at support@penny.finance
          </div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => window.location.href = "/chat"}
        >
          Ask Penny AI
        </button>
      </div>
    </div>
  );
}
