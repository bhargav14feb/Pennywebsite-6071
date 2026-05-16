import { Hono } from "hono";
import type { AppVariables } from "../types";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, authMiddleware } from "../middleware/auth";

export const goals = new Hono<{ Variables: AppVariables }>()
  .use("*", authMiddleware)
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const items = await db
      .select()
      .from(schema.goals)
      .where(eq(schema.goals.userId, user.id));
    return c.json({ goals: items }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json();
    const [goal] = await db.insert(schema.goals).values({
      userId: user.id,
      name: body.name,
      emoji: body.emoji || "🎯",
      targetAmount: parseFloat(body.targetAmount),
      currentAmount: parseFloat(body.currentAmount || 0),
      targetDate: body.targetDate,
    }).returning();
    return c.json({ goal }, 201);
  })
  .patch("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.param();
    const body = await c.req.json();
    const [goal] = await db.update(schema.goals)
      .set({
        name: body.name,
        targetAmount: body.targetAmount !== undefined ? parseFloat(body.targetAmount) : undefined,
        currentAmount: body.currentAmount !== undefined ? parseFloat(body.currentAmount) : undefined,
        targetDate: body.targetDate,
        emoji: body.emoji,
      })
      .where(and(eq(schema.goals.id, id), eq(schema.goals.userId, user.id)))
      .returning();
    return c.json({ goal }, 200);
  })
  .delete("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.param();
    await db.delete(schema.goals).where(
      and(eq(schema.goals.id, id), eq(schema.goals.userId, user.id))
    );
    return c.json({ success: true }, 200);
  });
