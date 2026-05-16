import { tool } from "ai";
import { z } from "zod";
import { db, withRetry } from "../../database";
import * as schema from "../../database/schema";
import { eq, and } from "drizzle-orm";

const SUB_ICONS: Record<string, string> = {
  netflix: "🎬", spotify: "🎵", "youtube premium": "▶️", youtube: "▶️",
  prime: "📦", hotstar: "🏏", zee5: "🎭",
  chatgpt: "✦", openai: "✦", claude: "🤖",
  notion: "📓", figma: "🎨", github: "🐙",
  slack: "💬", discord: "🎮", zoom: "📹",
  icloud: "☁️", dropbox: "📂", google: "🔍",
  gym: "💪", yoga: "🧘", fitness: "🏋️",
  default: "📱",
};

function pickIcon(name: string): string {
  const n = name.toLowerCase();
  for (const [k, v] of Object.entries(SUB_ICONS)) {
    if (n.includes(k)) return v;
  }
  return SUB_ICONS.default;
}

export const addSubscription = (userId: string) =>
  tool({
    description:
      "Add or track a subscription/recurring payment. Use when user says 'paid Netflix ₹649', 'subscribed to Spotify', 'added gym membership ₹999/month', 'I pay ₹299 for Hotstar'.",
    inputSchema: z.object({
      name: z.string().describe("Service name e.g. Netflix, Spotify, ChatGPT"),
      amount: z.number().positive().describe("Monthly/recurring amount in INR"),
      renewalDate: z
        .string()
        .describe(
          "Next renewal date YYYY-MM-DD. If user says 'renews on 15th' compute from current month."
        ),
      icon: z.string().optional().describe("Emoji icon — omit to auto-pick"),
    }),
    async execute({ name, amount, renewalDate, icon }) {
      // Check if subscription with same name already exists
      const existing = await db
        .select()
        .from(schema.subscriptions)
        .where(
          and(
            eq(schema.subscriptions.userId, userId),
            eq(schema.subscriptions.name, name)
          )
        );

      if (existing.length > 0) {
        // Update existing
        const [updated] = await withRetry(() =>
          db.update(schema.subscriptions)
            .set({ amount, renewalDate, isActive: true })
            .where(eq(schema.subscriptions.id, existing[0].id))
            .returning()
        );
        return {
          success: true,
          subscription: updated,
          message: `Updated ${icon ?? pickIcon(name)} ${name}: ₹${amount.toLocaleString("en-IN")}/mo, renews ${renewalDate}`,
        };
      }

      const [sub] = await withRetry(() =>
        db.insert(schema.subscriptions)
          .values({
            userId,
            name,
            amount,
            renewalDate,
            isActive: true,
            icon: icon ?? pickIcon(name),
          })
          .returning()
      );

      return {
        success: true,
        subscription: sub,
        message: `Tracking ${sub.icon} ${name}: ₹${amount.toLocaleString("en-IN")}/mo, renews ${renewalDate}`,
      };
    },
  });
