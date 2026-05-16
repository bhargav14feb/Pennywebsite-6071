import { createMiddleware } from "hono/factory";
import { auth } from "../auth";
import type { AppVariables } from "../types";

export const authMiddleware = createMiddleware<{ Variables: AppVariables }>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  c.set("user", (session?.user as AppVariables["user"]) ?? null);
  c.set("session", (session?.session as AppVariables["session"]) ?? null);
  return next();
});

export const requireAuth = createMiddleware<{ Variables: AppVariables }>(async (c, next) => {
  if (!c.get("user")) return c.json({ message: "Unauthorized" }, 401);
  return next();
});
