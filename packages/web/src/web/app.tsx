import { Route, Switch, Redirect } from "wouter";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { ProtectedRoute } from "./components/protected-route";
import { BottomNav } from "./components/bottom-nav";
import { Sidebar } from "./components/sidebar";
import { PennyAIPanel } from "./components/penny-ai-panel";
import { initTheme } from "./lib/theme";
import { useLocation } from "wouter";

import SignInPage from "./pages/sign-in";
import DashboardPage from "./pages/dashboard";
import TransactionsPage from "./pages/transactions";
import SubscriptionsPage from "./pages/subscriptions";
import GoalsPage from "./pages/goals";
import ProfilePage from "./pages/profile";
import InsightsPage from "./pages/insights";
import MemoriesPage from "./pages/memories";
import ChatPage from "./pages/chat";
import FaqPage from "./pages/faq";
import PrivacyPage from "./pages/privacy";
import TermsPage from "./pages/terms";

// Initialize theme on load
initTheme();

const AUTH_ROUTES = ["/sign-in", "/"];

// These routes get full-width center (no right AI panel)
const FULL_CENTER_ROUTES = ["/chat"];

function AppLayout() {
  const [location] = useLocation();
  const isAuthRoute = AUTH_ROUTES.includes(location);
  const isFullCenter = FULL_CENTER_ROUTES.includes(location);

  if (isAuthRoute) {
    return (
      <Switch>
        <Route path="/">
          <Redirect to="/sign-in" />
        </Route>
        <Route path="/sign-in" component={SignInPage} />
      </Switch>
    );
  }

  return (
    <div className="penny-shell">
      <Sidebar />
      <main className={`penny-main${isFullCenter ? " full-center" : ""}`}>
        <Switch>
          <Route path="/dashboard">
            <ProtectedRoute><DashboardPage /></ProtectedRoute>
          </Route>
          <Route path="/transactions">
            <ProtectedRoute><TransactionsPage /></ProtectedRoute>
          </Route>
          <Route path="/subscriptions">
            <ProtectedRoute><SubscriptionsPage /></ProtectedRoute>
          </Route>
          <Route path="/goals">
            <ProtectedRoute><GoalsPage /></ProtectedRoute>
          </Route>
          <Route path="/profile">
            <ProtectedRoute><ProfilePage /></ProtectedRoute>
          </Route>
          <Route path="/insights">
            <ProtectedRoute><InsightsPage /></ProtectedRoute>
          </Route>
          <Route path="/memories">
            <ProtectedRoute><MemoriesPage /></ProtectedRoute>
          </Route>
          <Route path="/chat">
            <ProtectedRoute><ChatPage /></ProtectedRoute>
          </Route>
          <Route path="/faq">
            <ProtectedRoute><FaqPage /></ProtectedRoute>
          </Route>
          <Route path="/privacy">
            <ProtectedRoute><PrivacyPage /></ProtectedRoute>
          </Route>
          <Route path="/terms">
            <ProtectedRoute><TermsPage /></ProtectedRoute>
          </Route>
        </Switch>
        <BottomNav />
      </main>
      {!isFullCenter && <PennyAIPanel />}
    </div>
  );
}

function App() {
  return (
    <Provider>
      <AppLayout />
      {import.meta.env.DEV && <AgentFeedback />}
      <RunableBadge />
    </Provider>
  );
}

export default App;
