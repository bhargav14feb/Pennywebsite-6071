import { tool } from "ai";
import { z } from "zod";
import { db, withRetry } from "../../database";
import * as schema from "../../database/schema";

function categorize(description: string | undefined | null): string {
  const d = (description ?? "").toLowerCase();
  if (/food|pizza|burger|zomato|swiggy|eat|lunch|dinner|breakfast|chai|coffee|resto|cafe|hotel|biryani|kfc|mcd|domino|snack|juice/.test(d)) return "Food & Dining";
  if (/uber|ola|petrol|fuel|metro|bus|cab|auto|rapido|train|flight|travel|toll/.test(d)) return "Transport";
  if (/amazon|flipkart|myntra|shop|cloth|dress|shoe|bag|shirt|pant|order|meesho|ajio/.test(d)) return "Shopping";
  if (/netflix|spotify|youtube|prime|hotstar|zee|sun|bookmyshow|movie|game|steam|ps|xbox|entertainment/.test(d)) return "Entertainment";
  if (/chatgpt|notion|github|figma|linear|slack|dropbox|subscription|sub|plan/.test(d)) return "Subscriptions";
  if (/gym|doctor|hospital|medicine|pharma|health|yoga|spa|medic/.test(d)) return "Health";
  return "Others";
}

export const addTransaction = (userId: string) =>
  tool({
    description:
      "Add an expense or income transaction. Use when user says things like 'spent ₹200 on food', 'paid ₹500 for petrol', 'salary came ₹50000', 'received ₹2000'. For income set type=income, for expenses set type=expense.",
    inputSchema: z.object({
      amount: z.number().positive().describe("Amount in INR (always positive)"),
      description: z.string().describe("What it was for"),
      category: z
        .enum([
          "Food & Dining",
          "Transport",
          "Shopping",
          "Entertainment",
          "Subscriptions",
          "Health",
          "Income",
          "Others",
        ])
        .optional()
        .describe("Category — omit to auto-detect"),
      date: z
        .string()
        .optional()
        .describe("ISO date YYYY-MM-DD — omit for today"),
      type: z
        .enum(["expense", "income"])
        .default("expense")
        .describe("Whether this is income or expense"),
    }),
    async execute({ amount, description, category, date, type }) {
      const safeDesc = description ?? "";
      const resolvedCategory =
        type === "income"
          ? "Income"
          : (category ?? categorize(safeDesc));
      const resolvedDate = date ?? new Date().toISOString().split("T")[0];

      const [tx] = await withRetry(() =>
        db.insert(schema.transactions)
          .values({
            userId,
            amount,
            description: safeDesc,
            category: resolvedCategory,
            date: resolvedDate,
          })
          .returning()
      );

      return {
        success: true,
        transaction: tx,
        message:
          type === "income"
            ? `Recorded ₹${amount.toLocaleString("en-IN")} income — ${safeDesc}`
            : `Added ₹${amount.toLocaleString("en-IN")} ${resolvedCategory} expense — ${safeDesc}`,
      };
    },
  });
