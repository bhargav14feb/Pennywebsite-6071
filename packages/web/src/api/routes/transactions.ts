import { Hono } from "hono";
import type { AppVariables } from "../types";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, authMiddleware } from "../middleware/auth";

// Simple AI categorization
function categorize(description: string): string {
  const d = description.toLowerCase();
  if (/food|pizza|burger|zomato|swiggy|eat|lunch|dinner|breakfast|chai|coffee|resto|cafe|hotel|biryani|kfc|mcd|domino/.test(d)) return "Food & Dining";
  if (/uber|ola|petrol|fuel|metro|bus|cab|auto|rapido|train|flight|travel/.test(d)) return "Transport";
  if (/amazon|flipkart|myntra|shop|cloth|dress|shoe|bag|shirt|pant|order/.test(d)) return "Shopping";
  if (/netflix|spotify|youtube|prime|hotstar|zee|sun|bookmyshow|movie|game|steam|ps|xbox/.test(d)) return "Entertainment";
  if (/netflix|spotify|chatgpt|notion|github|figma|linear|slack|dropbox|subscription|sub/.test(d)) return "Subscriptions";
  if (/gym|doctor|hospital|medicine|pharma|health|yoga|spa/.test(d)) return "Health";
  return "Others";
}

export const transactions = new Hono<{ Variables: AppVariables }>()
  .use("*", authMiddleware)
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const items = await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, user.id))
      .orderBy(desc(schema.transactions.createdAt));
    return c.json({ transactions: items }, 200);
  })
  .post("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const body = await c.req.json();
    
    // Parse natural language like "pizza 299" or "uber 140"
    let { amount, description, category, date } = body;
    
    if (!category) {
      category = categorize(description || "");
    }
    if (!date) {
      date = new Date().toISOString().split("T")[0];
    }

    const [tx] = await db.insert(schema.transactions).values({
      userId: user.id,
      amount: parseFloat(amount),
      description,
      category,
      date,
    }).returning();
    return c.json({ transaction: tx }, 201);
  })
  .delete("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.param();
    await db.delete(schema.transactions).where(
      and(eq(schema.transactions.id, id), eq(schema.transactions.userId, user.id))
    );
    return c.json({ success: true }, 200);
  });
