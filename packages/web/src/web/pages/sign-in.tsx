import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { authClient } from "../lib/auth";
import { Redirect, useLocation } from "wouter";

function PennyMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="var(--accent)"/>
      <rect x="8.5" y="7" width="3" height="14" rx="1.5" fill="var(--bg)"/>
      <path d="M11.5 7 H16 C18.2 7 20 8.8 20 11 C20 13.2 18.2 15 16 15 H11.5 Z" fill="var(--bg)"/>
    </svg>
  );
}

const FEATURES = [
  { icon: "💸", label: "Track every rupee", desc: "Smart transaction logging with AI categorization" },
  { icon: "📊", label: "Spending insights", desc: "Visual breakdowns that make sense of your money" },
  { icon: "🎯", label: "Savings goals", desc: "Set targets and watch your progress in real time" },
  { icon: "🤖", label: "AI advisor", desc: "Penny AI that knows your finances inside out" },
];

export default function SignInPage() {
  const { data: session, isPending } = authClient.useSession();
  const [, navigate] = useLocation();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isPending) {
    return (
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        height: "100dvh", background: "var(--bg)",
      }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <PennyMark size={40} />
          <div style={{ display: "flex", gap: 4 }}>
            {[0,1,2].map(i => (
              <div key={i} style={{
                width: 5, height: 5, borderRadius: "50%", background: "var(--accent)",
                animation: `typingDot 1.2s infinite`, animationDelay: `${i * 0.2}s`,
                opacity: 0.5,
              }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (session) return <Redirect to="/dashboard" />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({
          name: name || email.split("@")[0],
          email,
          password,
          callbackURL: "/dashboard",
        });
        if (res.error) throw new Error(res.error.message || "Sign up failed");
        navigate("/dashboard");
      } else {
        const res = await authClient.signIn.email({
          email,
          password,
          callbackURL: "/dashboard",
        });
        if (res.error) throw new Error(res.error.message || "Invalid credentials");
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signin-shell">
      {/* Left panel — branding */}
      <div className="signin-left">
        {/* Ambient glow */}
        <div style={{
          position: "absolute", top: "20%", left: "30%",
          width: 400, height: 400,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(111,207,160,0.08) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16,1,0.3,1] }}
          style={{
            display: "flex", flexDirection: "column", alignItems: "flex-start",
            padding: "0 56px",
            maxWidth: 480,
            position: "relative", zIndex: 1,
          }}
        >
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 48 }}>
            <PennyMark size={32} />
            <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.03em", color: "var(--text-1)" }}>Penny</span>
          </div>

          {/* Headline */}
          <h1 style={{
            fontSize: 38,
            fontWeight: 600,
            letterSpacing: "-0.04em",
            color: "var(--text-1)",
            lineHeight: 1.15,
            marginBottom: 16,
          }}>
            Your money,<br />
            <span style={{ color: "var(--accent)" }}>finally intelligent.</span>
          </h1>

          <p style={{
            fontSize: 15,
            color: "var(--text-2)",
            lineHeight: 1.65,
            marginBottom: 44,
            letterSpacing: "-0.005em",
          }}>
            Penny tracks your spending, spots patterns, and advises you — all powered by an AI that actually knows your finances.
          </p>

          {/* Features */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
                style={{ display: "flex", alignItems: "flex-start", gap: 14 }}
              >
                <div style={{
                  width: 38, height: 38,
                  borderRadius: 10,
                  background: "var(--surface-2)",
                  border: "1px solid var(--border-light)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 18, flexShrink: 0,
                }}>
                  {f.icon}
                </div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: "var(--text-1)", letterSpacing: "-0.01em" }}>
                    {f.label}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--text-3)", marginTop: 3, letterSpacing: "-0.005em" }}>
                    {f.desc}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Bottom tagline */}
        <div style={{
          position: "absolute", bottom: 28, left: 0, right: 0,
          textAlign: "center",
          fontSize: 11, color: "var(--text-4)",
          letterSpacing: "0.06em", textTransform: "uppercase",
        }}>
          Minimal by design · Smart by default
        </div>
      </div>

      {/* Right panel — auth form */}
      <div className="signin-right">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16,1,0.3,1] }}
          style={{ width: "100%", maxWidth: 340 }}
        >
          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.03em", color: "var(--text-1)", marginBottom: 6 }}>
              {mode === "signin" ? "Welcome back" : "Create account"}
            </h2>
            <p style={{ fontSize: 13, color: "var(--text-3)", letterSpacing: "-0.005em" }}>
              {mode === "signin" ? "Sign in to your Penny account" : "Start tracking your money with AI"}
            </p>
          </div>

          {/* Toggle */}
          <div style={{
            display: "flex", background: "var(--surface-2)", borderRadius: 10,
            padding: 3, marginBottom: 22, gap: 2,
            border: "1px solid var(--border)",
          }}>
            {(["signin", "signup"] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(""); }}
                style={{
                  flex: 1, padding: "8px 0", fontSize: 13,
                  fontWeight: mode === m ? 500 : 400,
                  fontFamily: "var(--font)",
                  border: "none", borderRadius: 8, cursor: "pointer",
                  background: mode === m ? "var(--surface)" : "transparent",
                  color: mode === m ? "var(--text-1)" : "var(--text-3)",
                  boxShadow: mode === m ? "0 1px 4px rgba(0,0,0,0.3)" : "none",
                  transition: "all 0.2s ease",
                  letterSpacing: "-0.01em",
                }}
              >
                {m === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <AnimatePresence>
              {mode === "signup" && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, height: 0, marginBottom: -10 }}
                  animate={{ opacity: 1, height: "auto", marginBottom: 0 }}
                  exit={{ opacity: 0, height: 0, marginBottom: -10 }}
                  transition={{ duration: 0.22 }}
                >
                  <input
                    className="input"
                    type="text"
                    placeholder="Your name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    style={{ marginBottom: 0 }}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <input
              className="input"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <input
              className="input"
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{
                    padding: "9px 12px",
                    background: "var(--red-light)",
                    border: "1px solid rgba(242,120,120,0.2)",
                    borderRadius: 8,
                    fontSize: 12.5,
                    color: "var(--red)",
                    letterSpacing: "-0.005em",
                  }}
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg w-full"
              style={{
                marginTop: 4,
                background: loading ? "var(--accent-dim)" : "var(--accent)",
                color: "var(--bg)",
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: "-0.01em",
              }}
            >
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div className="spinner" style={{ width: 14, height: 14, borderColor: "rgba(11,15,12,0.3)", borderTopColor: "var(--bg)" }} />
                  Please wait…
                </span>
              ) : (
                mode === "signin" ? "Sign in →" : "Create account →"
              )}
            </button>
          </form>

          <p style={{
            fontSize: 11,
            color: "var(--text-4)",
            textAlign: "center",
            marginTop: 20,
            letterSpacing: "0.01em",
          }}>
            By continuing, you agree to Penny's Terms & Privacy Policy
          </p>
        </motion.div>
      </div>
    </div>
  );
}
