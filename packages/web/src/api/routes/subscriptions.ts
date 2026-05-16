import { Hono } from "hono";
import type { AppVariables } from "../types";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, authMiddleware } from "../middleware/auth";

export const subscriptions = new Hono<{ Variables: AppVariables }>()
  .use("*", authMiddleware)
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const items = await db
      .select()
      .from(schema.subscriptions)
      .where(eq(schema.subscriptions.userId, user.id));
    return c.json({ subscriptions: items }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json();
    const [sub] = await db.insert(schema.subscriptions).values({
      userId: user.id,
      name: body.name,
      amount: parseFloat(body.amount),
      renewalDate: body.renewalDate,
      isActive: body.isActive !== undefined ? body.isActive : true,
      icon: body.icon || "📱",
    }).returning();
    return c.json({ subscription: sub }, 201);
  })
  .patch("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.param();
    const body = await c.req.json();
    const [sub] = await db.update(schema.subscriptions)
      .set({
        isActive: body.isActive,
        amount: body.amount !== undefined ? parseFloat(body.amount) : undefined,
        renewalDate: body.renewalDate,
      })
      .where(and(eq(schema.subscriptions.id, id), eq(schema.subscriptions.userId, user.id)))
      .returning();
    return c.json({ subscription: sub }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.param();
    await db.delete(schema.subscriptions).where(
      and(eq(schema.subscriptions.id, id), eq(schema.subscriptions.userId, user.id))
    );
    return c.json({ success: true }, 200);
  });
