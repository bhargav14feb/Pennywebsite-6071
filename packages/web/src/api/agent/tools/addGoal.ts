import { tool } from "ai";
import { z } from "zod";
import { db, withRetry } from "../../database";
import * as schema from "../../database/schema";
import { eq, and } from "drizzle-orm";

const GOAL_EMOJIS: Record<string, string> = {
  macbook: "💻", laptop: "💻", mac: "💻",
  phone: "📱", iphone: "📱", mobile: "📱",
  car: "🚗", bike: "🏍️", scooter: "🛵",
  travel: "✈️", trip: "🌍", vacation: "🏖️", goa: "🌴",
  house: "🏠", home: "🏡", flat: "🏢",
  wedding: "💍", marriage: "💒",
  education: "📚", course: "📖", study: "🎓",
  emergency: "🆘", fund: "🏦",
  gold: "🪙", jewellery: "💎",
  default: "🎯",
};

function pickEmoji(name: string | undefined | null): string {
  const n = (name ?? "").toLowerCase();
  for (const [k, v] of Object.entries(GOAL_EMOJIS)) {
    if (n.includes(k)) return v;
  }
  return GOAL_EMOJIS.default;
}

export const addGoal = (userId: string) =>
  tool({
    description:
      "Create a new savings goal. Use when user says 'I want to save for X', 'need ₹Y for Z by date', 'saving up for macbook', 'set a goal for vacation'. Also use updateGoal to add money to existing goal.",
    inputSchema: z.object({
      name: z.string().describe("Goal name e.g. MacBook, Goa Trip, Emergency Fund"),
      targetAmount: z.number().positive().describe("Target amount in INR"),
      currentAmount: z
        .number()
        .min(0)
        .default(0)
        .describe("Already saved amount"),
      targetDate: z
        .string()
        .optional()
        .describe("Target date YYYY-MM-DD — omit if not specified"),
      emoji: z.string().optional().describe("Emoji — omit to auto-pick"),
    }),
    async execute({ name, targetAmount, currentAmount, targetDate, emoji }) {
      const [goal] = await withRetry(() =>
        db.insert(schema.goals)
          .values({
            userId,
            name,
            emoji: emoji ?? pickEmoji(name),
            targetAmount,
            currentAmount,
            targetDate,
          })
          .returning()
      );

      return {
        success: true,
        goal,
        message: `Goal created: ${goal.emoji} ${name} — ₹${targetAmount.toLocaleString("en-IN")}${targetDate ? ` by ${targetDate}` : ""}`,
      };
    },
  });

export const updateGoal = (userId: string) =>
  tool({
    description:
      "Add money to or update an existing savings goal. Use when user says 'added ₹5000 to MacBook fund', 'saved more for trip', 'put money in emergency fund'.",
    inputSchema: z.object({
      goalName: z.string().describe("Name of the goal to find (partial match)"),
      addAmount: z
        .number()
        .positive()
        .optional()
        .describe("Amount to add to currentAmount"),
      newCurrentAmount: z
        .number()
        .min(0)
        .optional()
        .describe("Set currentAmount directly"),
    }),
    async execute({ goalName, addAmount, newCurrentAmount }) {
      const allGoals = await db
        .select()
        .from(schema.goals)
        .where(eq(schema.goals.userId, userId));

      const safeGoalName = (goalName ?? "").toLowerCase();
      const match = allGoals.find((g) =>
        (g.name ?? "").toLowerCase().includes(safeGoalName)
      );

      if (!match) {
        return {
          success: false,
          message: `No goal found matching "${goalName}". Use addGoal to create it first.`,
        };
      }

      const newAmount =
        newCurrentAmount !== undefined
          ? newCurrentAmount
          : match.currentAmount + (addAmount ?? 0);

      const [updated] = await withRetry(() =>
        db.update(schema.goals)
          .set({ currentAmount: newAmount })
          .where(and(eq(schema.goals.id, match.id), eq(schema.goals.userId, userId)))
          .returning()
      );

      const pct = Math.round((newAmount / match.targetAmount) * 100);
      return {
        success: true,
        goal: updated,
        message: `${match.emoji} ${match.name}: ₹${newAmount.toLocaleString("en-IN")} / ₹${match.targetAmount.toLocaleString("en-IN")} (${pct}%)`,
      };
    },
  });
