import { Redirect } from "wouter";
import { authClient } from "../lib/auth";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100dvh",
        background: "var(--bg)",
      }}>
        <div className="ai-orb" style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: "var(--accent)",
          opacity: 0.8,
        }} />
      </div>
    );
  }
  if (!session) return <Redirect to="/sign-in" />;
  return <>{children}</>;
}
