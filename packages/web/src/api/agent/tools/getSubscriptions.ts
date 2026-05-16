import { tool } from "ai";
import { z } from "zod";
import { db, withRetry } from "../../database";
import * as schema from "../../database/schema";
import { eq } from "drizzle-orm";

export const getSubscriptions = (userId: string) =>
  tool({
    description:
      "Fetch all subscriptions for the user. Use when user asks about their subscriptions, recurring payments, or monthly bills.",
    inputSchema: z.object({}),
    async execute() {
      const subs = await db
        .select()
        .from(schema.subscriptions)
        .where(eq(schema.subscriptions.userId, userId));
      const active = subs.filter((s) => s.isActive);
      const total = active.reduce((a, b) => a + b.amount, 0);
      return {
        subscriptions: subs,
        activeSubs: active.length,
        monthlyTotal: total,
        annualTotal: total * 12,
      };
    },
  });

export const cancelSubscription = (userId: string) =>
  tool({
    description:
      "Mark a subscription as cancelled/inactive. Use when user says 'cancel Netflix', 'I cancelled Spotify', 'removed subscription'.",
    inputSchema: z.object({
      name: z.string().describe("Subscription name to cancel"),
    }),
    async execute({ name }) {
      const subs = await db
        .select()
        .from(schema.subscriptions)
        .where(eq(schema.subscriptions.userId, userId));
      const safeName = (name ?? "").toLowerCase();
      const match = subs.find((s) =>
        (s.name ?? "").toLowerCase().includes(safeName)
      );

      if (!match) {
        return {
          success: false,
          error: `No subscription found matching "${name}"`,
          available: subs.map((s) => s.name),
        };
      }

      await withRetry(() =>
        db
          .update(schema.subscriptions)
          .set({ isActive: false })
          .where(eq(schema.subscriptions.id, match.id))
      );

      return {
        success: true,
        message: `${match.icon} ${match.name} cancelled — saving ₹${match.amount.toLocaleString("en-IN")}/month`,
      };
    },
  });
