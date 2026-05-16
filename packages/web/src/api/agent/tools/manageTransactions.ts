import { tool } from "ai";
import { z } from "zod";
import { db, withRetry } from "../../database";
import * as schema from "../../database/schema";
import { eq, and } from "drizzle-orm";

export const getRecentTransactions = (userId: string) =>
  tool({
    description:
      "Get recent transactions. Use when user asks about their recent spending, last few purchases, or wants to see what they spent on.",
    inputSchema: z.object({
      limit: z.number().default(10).describe("How many transactions to return"),
      category: z.string().optional().describe("Filter by category"),
    }),
    async execute({ limit, category }) {
      const txs = await db
        .select()
        .from(schema.transactions)
        .where(eq(schema.transactions.userId, userId));

      let filtered = txs.sort((a, b) => b.date.localeCompare(a.date));
      if (category) {
        const safeCat = (category ?? "").toLowerCase();
        filtered = filtered.filter((t) =>
          (t.category ?? "").toLowerCase().includes(safeCat)
        );
      }
      return filtered.slice(0, limit);
    },
  });

export const deleteTransaction = (userId: string) =>
  tool({
    description:
      "Delete a transaction. Use when user says 'remove that transaction', 'delete the Netflix charge', 'undo that expense'.",
    inputSchema: z.object({
      transactionId: z.string().describe("The ID of the transaction to delete"),
    }),
    async execute({ transactionId }) {
      const txs = await db
        .select()
        .from(schema.transactions)
        .where(eq(schema.transactions.id, transactionId));

      if (!txs[0] || txs[0].userId !== userId) {
        return { success: false, error: "Transaction not found" };
      }

      await withRetry(() =>
        db
          .delete(schema.transactions)
          .where(eq(schema.transactions.id, transactionId))
      );

      return {
        success: true,
        message: `Deleted: ₹${txs[0].amount} — ${txs[0].description}`,
      };
    },
  });

export const setMonthlyIncome = (userId: string) =>
  tool({
    description:
      "Save or update the user's monthly income. Use when user mentions their salary or income.",
    inputSchema: z.object({
      amount: z.number().positive().describe("Monthly income in INR"),
    }),
    async execute({ amount }) {
      const existing = await db
        .select()
        .from(schema.userProfiles)
        .where(eq(schema.userProfiles.userId, userId));

      if (existing[0]) {
        await withRetry(() =>
          db.update(schema.userProfiles)
            .set({ monthlyIncome: amount, updatedAt: new Date() })
            .where(eq(schema.userProfiles.userId, userId))
        );
      } else {
        await withRetry(() =>
          db.insert(schema.userProfiles)
            .values({ userId, monthlyIncome: amount })
        );
      }

      return {
        success: true,
        message: `Monthly income set to ₹${amount.toLocaleString("en-IN")}`,
      };
    },
  });

export const getProfile = (userId: string) =>
  tool({
    description:
      "Get the user's financial profile — income, savings goal percentage. Use when personalizing advice or budget calculations.",
    inputSchema: z.object({}),
    async execute() {
      const profiles = await db
        .select()
        .from(schema.userProfiles)
        .where(eq(schema.userProfiles.userId, userId));
      return profiles[0] || { monthlyIncome: null, savingsGoalPct: null };
    },
  });
