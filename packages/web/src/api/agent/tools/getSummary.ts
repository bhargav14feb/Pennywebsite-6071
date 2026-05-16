import { tool } from "ai";
import { z } from "zod";
import { db } from "../../database";
import * as schema from "../../database/schema";
import { eq } from "drizzle-orm";

export const getSummary = (userId: string) =>
  tool({
    description:
      "Get user's financial summary — spending, income, goals progress, subscriptions. Use when user asks 'how am I doing', 'what did I spend this month', 'show my finances', 'am I on track', 'review my spending'.",
    inputSchema: z.object({
      period: z
        .enum(["today", "week", "month", "all"])
        .default("month")
        .describe("Time period for summary"),
    }),
    async execute({ period }) {
      const now = new Date();
      let startDate: string;

      if (period === "today") {
        startDate = now.toISOString().split("T")[0];
      } else if (period === "week") {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        startDate = d.toISOString().split("T")[0];
      } else if (period === "month") {
        startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
      } else {
        startDate = "2000-01-01";
      }

      const [txs, goals, subs] = await Promise.all([
        db.select().from(schema.transactions).where(eq(schema.transactions.userId, userId)),
        db.select().from(schema.goals).where(eq(schema.goals.userId, userId)),
        db.select().from(schema.subscriptions).where(eq(schema.subscriptions.userId, userId)),
      ]);

      const filteredTxs = txs.filter((t) => t.date >= startDate);

      const expenses = filteredTxs.filter((t) => t.category !== "Income");
      const income = filteredTxs.filter((t) => t.category === "Income");

      const totalExpenses = expenses.reduce((a, b) => a + b.amount, 0);
      const totalIncome = income.reduce((a, b) => a + b.amount, 0);

      const categoryBreakdown: Record<string, number> = {};
      for (const tx of expenses) {
        categoryBreakdown[tx.category] = (categoryBreakdown[tx.category] || 0) + tx.amount;
      }

      const topCategory = Object.entries(categoryBreakdown).sort((a, b) => b[1] - a[1])[0];

      const activeSubs = subs.filter((s) => s.isActive);
      const monthlySubTotal = activeSubs.reduce((a, b) => a + b.amount, 0);

      const goalsProgress = goals.map((g) => ({
        name: g.name,
        emoji: g.emoji,
        current: g.currentAmount,
        target: g.targetAmount,
        pct: Math.round((g.currentAmount / g.targetAmount) * 100),
        remaining: g.targetAmount - g.currentAmount,
      }));

      return {
        period,
        totalExpenses,
        totalIncome,
        net: totalIncome - totalExpenses,
        categoryBreakdown,
        topSpendingCategory: topCategory ? { name: topCategory[0], amount: topCategory[1] } : null,
        transactionCount: filteredTxs.length,
        activeSubs: activeSubs.length,
        monthlySubCost: monthlySubTotal,
        goals: goalsProgress,
      };
    },
  });
