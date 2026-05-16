import { Hono } from "hono";
import { db } from "../database";
import * as schema from "../database/schema";
import { eq, and } from "drizzle-orm";
import type { AppVariables } from "../types";
import { requireAuth, authMiddleware } from "../middleware/auth";

export const memoriesRoute = new Hono<{ Variables: AppVariables }>()
  .use("*", authMiddleware)

  // GET /api/memories — list all memories for user
  .get("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const mems = await db
      .select()
      .from(schema.memories)
      .where(eq(schema.memories.userId, user.id));

    // Sort: pinned first, then by date desc
    const sorted = mems.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
    });

    return c.json({ memories: sorted, count: sorted.length });
  })

  // POST /api/memories — manually add a memory
  .post("/", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { content, category } = await c.req.json();

    if (!content || typeof content !== "string") {
      return c.json({ error: "Content required" }, 400);
    }

    const [mem] = await db
      .insert(schema.memories)
      .values({
        userId: user.id,
        content: content.trim(),
        category: category || "general",
        source: "user",
      })
      .returning();

    return c.json({ memory: mem });
  })

  // PATCH /api/memories/:id — edit or pin/unpin
  .patch("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.param();
    const updates = await c.req.json();

    const existing = await db
      .select()
      .from(schema.memories)
      .where(eq(schema.memories.id, id));

    if (!existing[0] || existing[0].userId !== user.id) {
      return c.json({ error: "Not found" }, 404);
    }

    const allowed: Record<string, unknown> = {};
    if (typeof updates.content === "string") allowed.content = updates.content.trim();
    if (typeof updates.isPinned === "boolean") allowed.isPinned = updates.isPinned;
    if (typeof updates.category === "string") allowed.category = updates.category;
    allowed.updatedAt = new Date();

    const [updated] = await db
      .update(schema.memories)
      .set(allowed)
      .where(eq(schema.memories.id, id))
      .returning();

    return c.json({ memory: updated });
  })

  // DELETE /api/memories/:id
  .delete("/:id", requireAuth, async (c) => {
    const user = c.get("user")!;
    const { id } = c.req.param();

    const existing = await db
      .select()
      .from(schema.memories)
      .where(eq(schema.memories.id, id));

    if (!existing[0] || existing[0].userId !== user.id) {
      return c.json({ error: "Not found" }, 404);
    }

    await db.delete(schema.memories).where(eq(schema.memories.id, id));
    return c.json({ success: true });
  });
