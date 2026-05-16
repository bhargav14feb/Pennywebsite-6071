import { motion } from "framer-motion";
import { useLocation } from "wouter";

const SECTIONS = [
  {
    title: "Information We Collect",
    content: `Penny collects only the data you provide directly:

• **Account data** — your name and email address when you sign up.
• **Financial data** — transactions, subscriptions, and savings goals you enter.
• **Conversation data** — messages you send to Penny AI and the memories she learns from them.
• **Usage data** — basic app interaction logs to improve performance (no third-party analytics).

We do not collect payment card numbers, bank credentials, or any data from third-party financial institutions.`,
  },
  {
    title: "How We Use Your Data",
    content: `Your data is used exclusively to:

• Power the Penny AI assistant with relevant context about your finances.
• Display your transactions, goals, subscriptions, and insights.
• Store memories that help Penny give you personalized advice.
• Send essential account notifications (no marketing emails).

We never sell, rent, or share your personal data with advertisers or third parties.`,
  },
  {
    title: "Data Storage & Security",
    content: `• All data is stored in encrypted databases with access controls.
• Communications are encrypted in transit via TLS 1.3.
• AI conversations use your session context only — not shared across accounts.
• We retain your data as long as your account is active. Deleting your account permanently removes all stored data within 30 days.`,
  },
  {
    title: "AI & Machine Learning",
    content: `Penny's AI is powered by large language models. When you chat:

• Your messages are sent to AI providers (OpenAI or compatible) to generate responses.
• AI providers' data processing terms apply to message content.
• We do not use your financial data to train AI models.
• Penny's "memories" are stored on our servers, not within the AI model itself.`,
  },
  {
    title: "Your Rights",
    content: `You have the right to:

• **Access** — view all data we hold about you at any time through the app.
• **Edit** — modify your memories and financial entries directly in the app.
• **Delete** — remove any individual memory, transaction, or goal, or delete your entire account.
• **Export** — contact us to request a full data export in JSON format.
• **Opt out** — disable AI memory learning from the Profile settings.`,
  },
  {
    title: "Cookies & Local Storage",
    content: `Penny uses minimal browser storage:

• **Session cookies** — to keep you signed in securely.
• **Local storage** — to save your theme preference (dark/light mode).

No advertising or tracking cookies are used.`,
  },
  {
    title: "Changes to This Policy",
    content: `We may update this Privacy Policy as the product evolves. When we make significant changes, we'll notify you via in-app banner at least 14 days before the changes take effect. Continued use after that date constitutes acceptance.`,
  },
  {
    title: "Contact",
    content: `Questions about privacy? Reach us at **privacy@penny.finance**. We respond within 2 business days.`,
  },
];

function renderContent(text: string) {
  return text.split("\n").map((line, i) => {
    if (!line.trim()) return <br key={i} />;
    const parts = line.split(/\*\*(.+?)\*\*/g);
    const rendered = parts.map((part, j) =>
      j % 2 === 1
        ? <strong key={j} style={{ color: "var(--text-1)", fontWeight: 600 }}>{part}</strong>
        : part
    );
    if (line.startsWith("•")) {
      return (
        <div key={i} style={{ display: "flex", gap: 10, marginBottom: 5 }}>
          <span style={{ color: "var(--accent)", flexShrink: 0, marginTop: 1 }}>•</span>
          <span>{rendered}</span>
        </div>
      );
    }
    return <p key={i} style={{ marginBottom: 6 }}>{rendered}</p>;
  });
}

export default function PrivacyPage() {
  const [, navigate] = useLocation();

  return (
    <div className="page-content page-enter">
      {/* Header */}
      <div className="page-header">
        <button
          onClick={() => navigate("/profile")}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "none", border: "none", cursor: "pointer",
            color: "var(--text-3)", fontSize: 13, padding: "0 0 12px 0",
            transition: "color 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.color = "var(--text-1)")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--text-3)")}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12 19 5 12 12 5"/>
          </svg>
          Back to Profile
        </button>
        <h1 className="page-title">Privacy Policy</h1>
        <p className="page-subtitle">Last updated May 2025 · Effective immediately</p>
      </div>

      {/* Intro */}
      <motion.div
        className="card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        style={{
          marginBottom: 20,
          background: "var(--accent-pale)",
          border: "1px solid var(--border-accent)",
          padding: "16px 20px",
        }}
      >
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <span style={{ fontSize: 20, flexShrink: 0 }}>🔒</span>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-1)", marginBottom: 4 }}>
              Your privacy is fundamental to Penny
            </div>
            <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.6 }}>
              We built Penny with a privacy-first architecture. Your financial data stays yours — we never sell it, and we use it only to make the app work for you.
            </div>
          </div>
        </div>
      </motion.div>

      {/* Sections */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {SECTIONS.map((section, i) => (
          <motion.div
            key={section.title}
            className="card"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + i * 0.05, duration: 0.3 }}
          >
            <div style={{
              fontSize: 13.5, fontWeight: 600, color: "var(--text-1)",
              letterSpacing: "-0.015em", marginBottom: 12,
              paddingBottom: 10, borderBottom: "1px solid var(--border)",
            }}>
              {i + 1}. {section.title}
            </div>
            <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.7, letterSpacing: "-0.005em" }}>
              {renderContent(section.content)}
            </div>
          </motion.div>
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: 28, fontSize: 11, color: "var(--text-4)" }}>
        Penny AI Finance · privacy@penny.finance
      </div>
    </div>
  );
}
