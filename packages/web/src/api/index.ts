import { Hono } from 'hono';
import { cors } from "hono/cors";
import { auth } from "./auth";
import { authMiddleware } from "./middleware/auth";
import { transactions } from "./routes/transactions";
import { goals } from "./routes/goals";
import { subscriptions } from "./routes/subscriptions";
import { insights } from "./routes/insights";
import { chat } from "./routes/chat";
import { profile } from "./routes/profile";
import { memoriesRoute } from "./routes/memories";

const app = new Hono()
  .use(cors({ origin: (origin) => origin ?? "*", credentials: true }))
  .on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw))
  .basePath("api")
  .use("*", authMiddleware)
  .get("/health", (c) => c.json({ status: "ok" }, 200))
  .route("/transactions", transactions)
  .route("/goals", goals)
  .route("/subscriptions", subscriptions)
  .route("/insights", insights)
  .route("/chat", chat)
  .route("/profile", profile)
  .route("/memories", memoriesRoute)

export type AppType = typeof app;
export default app;
