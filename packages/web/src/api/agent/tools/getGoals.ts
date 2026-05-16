import { tool } from "ai";
import { z } from "zod";
import { db, withRetry } from "../../database";
import * as schema from "../../database/schema";
import { eq } from "drizzle-orm";

export const getGoals = (userId: string) =>
  tool({
    description:
      "Fetch all savings goals for the user. Use when user asks about their goals, savings targets, progress, or wants to know what goals they have set.",
    inputSchema: z.object({}),
    async execute() {
      const goals = await db.select().from(schema.goals).where(eq(schema.goals.userId, userId));
      return goals.map((g) => ({
        id: g.id,
        name: g.name ?? "",
        emoji: g.emoji ?? "🎯",
        targetAmount: g.targetAmount ?? 0,
        currentAmount: g.currentAmount ?? 0,
        targetDate: g.targetDate ?? null,
        percentComplete: g.targetAmount ? Math.round(((g.currentAmount ?? 0) / g.targetAmount) * 100) : 0,
        remaining: (g.targetAmount ?? 0) - (g.currentAmount ?? 0),
      }));
    },
  });

export const updateGoalProgress = (userId: string) =>
  tool({
    description:
      "Add money to a savings goal. Use when user says 'added X to my MacBook goal', 'saved ₹500 for vacation', 'put money toward goal'.",
    inputSchema: z.object({
      goalId: z.string().optional().describe("Goal ID — if known"),
      goalName: z.string().optional().describe("Goal name — used to find the goal if ID not known"),
      amount: z.number().positive().describe("Amount to add to the goal in INR"),
    }),
    async execute({ goalId, goalName, amount }) {
      let goal;
      if (goalId) {
        const results = await db.select().from(schema.goals).where(eq(schema.goals.id, goalId));
        goal = results[0];
      } else if (goalName) {
        const allGoals = await db.select().from(schema.goals).where(eq(schema.goals.userId, userId));
        const safeGoalName = (goalName ?? "").toLowerCase();
        goal = allGoals.find((g) =>
          (g.name ?? "").toLowerCase().includes(safeGoalName)
        );
      }

      if (!goal) {
        const allGoals = await db.select().from(schema.goals).where(eq(schema.goals.userId, userId));
        return {
          success: false,
          error: "Goal not found",
          availableGoals: allGoals.map((g) => ({ id: g.id, name: g.name })),
        };
      }

      const newAmount = Math.min(goal.currentAmount + amount, goal.targetAmount);
      await withRetry(() =>
        db
          .update(schema.goals)
          .set({ currentAmount: newAmount })
          .where(eq(schema.goals.id, goal.id))
      );

      const pct = Math.round((newAmount / goal.targetAmount) * 100);
      return {
        success: true,
        goal: { ...goal, currentAmount: newAmount, percentComplete: pct },
        message: `Added ₹${amount.toLocaleString("en-IN")} to ${goal.emoji} ${goal.name} — now ${pct}% complete`,
      };
    },
  });
