import { Hono } from "hono";
import type { AppVariables } from "../types";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, gte } from "drizzle-orm";
import { requireAuth, authMiddleware } from "../middleware/auth";

// Mock AI insights generator
function generateInsights(txs: typeof schema.transactions.$inferSelect[]) {
  const insights = [];

  if (txs.length === 0) {
    return [{
      id: "welcome",
      type: "tip",
      title: "Welcome to Penny",
      message: "Start adding your expenses to get personalized AI insights about your spending habits.",
      cta: "Add expense",
      ctaAction: "/transactions",
    }];
  }

  // Category spending
  const categoryTotals: Record<string, number> = {};
  for (const tx of txs) {
    categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
  }

  const totalSpent = Object.values(categoryTotals).reduce((a, b) => a + b, 0);

  // Food insight
  const foodSpend = categoryTotals["Food & Dining"] || 0;
  if (foodSpend > 1500) {
    const lateNightEst = Math.round(foodSpend * 0.4);
    insights.push({
      id: "food-late",
      type: "warning",
      title: "Late night orders",
      message: `You spent ₹${Math.round(foodSpend).toLocaleString("en-IN")} on food this month. Reducing 2 orders/week can save ~₹${Math.round(foodSpend * 0.3).toLocaleString("en-IN")} monthly.`,
      cta: "Show me how",
      ctaAction: "/transactions",
    });
  }

  // Weekend spending
  const weekendTxs = txs.filter(tx => {
    const day = new Date(tx.date).getDay();
    return day === 0 || day === 6;
  });
  const weekendTotal = weekendTxs.reduce((a, b) => a + b.amount, 0);
  const weekdayTotal = totalSpent - weekendTotal;
  const weekendDays = 8; // ~8 weekend days per month
  const weekdayDays = 22;
  if (weekendTotal / weekendDays > weekdayTotal / weekdayDays * 1.5) {
    insights.push({
      id: "weekend-spending",
      type: "info",
      title: "Weekend splurge detected",
      message: `Your weekend spending is ${Math.round((weekendTotal / weekendDays) / (weekdayTotal / weekdayDays) * 10) / 10}x higher than weekdays. Small adjustments can add up.`,
      cta: "See breakdown",
      ctaAction: "/transactions",
    });
  }

  // Shopping insight
  const shoppingSpend = categoryTotals["Shopping"] || 0;
  if (shoppingSpend > 2000) {
    insights.push({
      id: "shopping",
      type: "info",
      title: "Shopping habits",
      message: `₹${Math.round(shoppingSpend).toLocaleString("en-IN")} on shopping this month. Consider a 24-hour rule before impulse buys.`,
      cta: "Track goals instead",
      ctaAction: "/goals",
    });
  }

  // Transport
  const transportSpend = categoryTotals["Transport"] || 0;
  if (transportSpend > 800) {
    insights.push({
      id: "transport",
      type: "tip",
      title: "Transport costs adding up",
      message: `₹${Math.round(transportSpend).toLocaleString("en-IN")} on transport. If you commute regularly, a monthly pass could save you more.`,
      cta: null,
      ctaAction: null,
    });
  }

  // Positive insight
  if (totalSpent < 5000 && txs.length > 3) {
    insights.push({
      id: "positive",
      type: "success",
      title: "You're doing great!",
      message: `Only ₹${Math.round(totalSpent).toLocaleString("en-IN")} spent this month. You're well within a healthy budget range.`,
      cta: "Set a goal",
      ctaAction: "/goals",
    });
  }

  return insights.slice(0, 3);
}

export const insights = new Hono<{ Variables: AppVariables }>()
  .use("*", authMiddleware)
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    
    // Get current month transactions
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    
    const txs = await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, user.id));

    const monthTxs = txs.filter(tx => tx.date >= monthStart);
    
    const insightsList = generateInsights(monthTxs);
    
    // Dashboard summary
    const categoryTotals: Record<string, number> = {};
    let totalSpent = 0;
    for (const tx of monthTxs) {
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
      totalSpent += tx.amount;
    }

    // Spending by day for chart (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split("T")[0];
    });

    const dailySpending = last7Days.map(day => ({
      day: new Date(day).toLocaleDateString("en-IN", { weekday: "short" }),
      date: day,
      amount: txs.filter(tx => tx.date === day).reduce((a, b) => a + b.amount, 0),
    }));

    // Today spending
    const todayStr = new Date().toISOString().split("T")[0];
    const todaySpend = txs.filter(tx => tx.date === todayStr).reduce((a, b) => a + b.amount, 0);
    const todayTxs = txs.filter(tx => tx.date === todayStr);

    // Last month total (mock: 85% of current for comparison)
    const lastMonthTotal = totalSpent * 0.85;

    return c.json({
      insights: insightsList,
      summary: {
        totalSpent,
        lastMonthTotal,
        percentChange: lastMonthTotal > 0 ? Math.round(((totalSpent - lastMonthTotal) / lastMonthTotal) * 100) : 0,
        categoryTotals,
        dailySpending,
        todaySpend,
        todayTxCount: todayTxs.length,
      }
    }, 200);
  });
