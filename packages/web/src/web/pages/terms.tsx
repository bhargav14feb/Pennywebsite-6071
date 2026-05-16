import { motion } from "framer-motion";
import { useLocation } from "wouter";

const SECTIONS = [
  {
    title: "Acceptance of Terms",
    content: `By creating a Penny account and using the application, you agree to these Terms of Service. If you do not agree, please do not use Penny.

These terms apply to the web application, mobile apps, and any APIs provided by Penny AI Finance.`,
  },
  {
    title: "Description of Service",
    content: `Penny is an AI-powered personal finance dashboard that helps you:

• Track daily expenses and categorize transactions.
• Monitor recurring subscriptions and their costs.
• Set and track savings goals.
• Receive AI-generated financial insights and advice.
• Chat with an AI assistant about your finances.

Penny is a **personal productivity tool**, not a licensed financial advisor. Nothing in the app constitutes professional financial, investment, tax, or legal advice.`,
  },
  {
    title: "Account Responsibilities",
    content: `You are responsible for:

• Providing accurate information when creating your account.
• Maintaining the confidentiality of your login credentials.
• All activity that occurs under your account.
• Keeping your email address current so we can contact you.

You must be at least 18 years old to use Penny. Accounts for minors are not permitted.`,
  },
  {
    title: "Acceptable Use",
    content: `You agree NOT to:

• Use Penny for any illegal purpose or to violate any laws.
• Attempt to reverse engineer, scrape, or extract data from the application.
• Impersonate other users or create fake accounts.
• Upload false financial data to manipulate AI responses.
• Use automated tools to access the service without prior written consent.
• Resell or redistribute access to Penny's services.`,
  },
  {
    title: "AI-Generated Content",
    content: `Penny's AI assistant generates responses based on your data and general financial knowledge. Important limitations:

• **Not financial advice** — AI responses are informational only. Consult a certified financial planner for professional advice.
• **May be inaccurate** — AI can make mistakes. Always verify important financial decisions independently.
• **No guarantees** — Penny does not guarantee any financial outcomes based on AI recommendations.
• **Memory** — Penny stores contextual memories to improve responses. You can view, edit, and delete these at any time.`,
  },
  {
    title: "Data & Privacy",
    content: `Our Privacy Policy (accessible from your Profile) governs data collection and use. By using Penny, you also agree to the Privacy Policy.

Key points:
• You own your financial data.
• We process it only to provide the service.
• You can delete your account and all data at any time.`,
  },
  {
    title: "Service Availability",
    content: `We strive to keep Penny available 24/7 but do not guarantee uninterrupted access. We may:

• Perform scheduled maintenance with advance notice when possible.
• Experience unexpected outages due to infrastructure issues.
• Modify, suspend, or discontinue features with reasonable notice.

We are not liable for losses resulting from service interruptions.`,
  },
  {
    title: "Limitation of Liability",
    content: `To the maximum extent permitted by law:

• Penny is provided "as is" without warranties of any kind.
• We are not liable for financial decisions made based on app data or AI responses.
• Our total liability to you shall not exceed the amount you paid for the service in the 3 months preceding any claim.
• We are not liable for indirect, incidental, or consequential damages.`,
  },
  {
    title: "Termination",
    content: `Either party may terminate at any time:

• **You** — delete your account from Profile → Danger Zone → Delete Account.
• **We** — may suspend or terminate accounts that violate these terms, with or without notice.

Upon termination, your data will be permanently deleted within 30 days.`,
  },
  {
    title: "Governing Law",
    content: `These terms are governed by the laws of India. Any disputes shall be resolved in the courts of Mumbai, Maharashtra, India.

If any provision of these terms is found unenforceable, the remaining provisions continue in full force.`,
  },
  {
    title: "Changes to Terms",
    content: `We may update these terms as the service evolves. We'll notify you via in-app banner at least 14 days before significant changes take effect. Continued use after that date constitutes acceptance of the new terms.`,
  },
  {
    title: "Contact",
    content: `Questions about these terms? Contact us at **legal@penny.finance**. We respond within 3 business days.`,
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

export default function TermsPage() {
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
        <h1 className="page-title">Terms of Service</h1>
        <p className="page-subtitle">Last updated May 2025 · Effective immediately</p>
      </div>

      {/* Summary banner */}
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
          <span style={{ fontSize: 20, flexShrink: 0 }}>📋</span>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-1)", marginBottom: 4 }}>
              Plain-English summary
            </div>
            <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.6 }}>
              Use Penny to manage your own finances. Don't misuse the service. Your data is yours. Penny gives helpful AI insights — not professional financial advice. You can leave and delete everything anytime.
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
            transition={{ delay: 0.05 + i * 0.04, duration: 0.3 }}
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
        Penny AI Finance · legal@penny.finance
      </div>
    </div>
  );
}
