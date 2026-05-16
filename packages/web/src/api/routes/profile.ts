import { Hono } from "hono";
import type { AppVariables } from "../types";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq } from "drizzle-orm";
import { requireAuth, authMiddleware } from "../middleware/auth";

export const profile = new Hono<{ Variables: AppVariables }>()
  .use("*", authMiddleware)
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const [p] = await db
      .select()
      .from(schema.userProfiles)
      .where(eq(schema.userProfiles.userId, user.id));
    return c.json({ profile: p ?? null }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json();

    const existing = await db
      .select()
      .from(schema.userProfiles)
      .where(eq(schema.userProfiles.userId, user.id));

    if (existing.length > 0) {
      const [updated] = await db
        .update(schema.userProfiles)
        .set({
          monthlyIncome: body.monthlyIncome,
          savingsGoalPct: body.savingsGoalPct,
          onboardingComplete: body.onboardingComplete ?? true,
          updatedAt: new Date(),
        })
        .where(eq(schema.userProfiles.userId, user.id))
        .returning();
      return c.json({ profile: updated }, 200);
    }

    const [created] = await db
      .insert(schema.userProfiles)
      .values({
        userId: user.id,
        monthlyIncome: body.monthlyIncome,
        savingsGoalPct: body.savingsGoalPct,
        onboardingComplete: body.onboardingComplete ?? true,
      })
      .returning();
    return c.json({ profile: created }, 201);
  });
