import { tool } from "ai";
import { z } from "zod";
import { db, withRetry } from "../../database";
import * as schema from "../../database/schema";
import { eq } from "drizzle-orm";

const MEMORY_CATEGORIES = ["general", "goal", "habit", "spending", "preference", "insight"] as const;

export const saveMemory = (userId: string) =>
  tool({
    description:
      "Save an important fact or preference about the user to long-term memory. Use when user mentions their income, savings targets, spending habits, preferences, or recurring patterns. Also use proactively when you notice important patterns.",
    inputSchema: z.object({
      content: z.string().describe("The memory to store — concise, 1-2 sentences"),
      category: z.enum(MEMORY_CATEGORIES).describe("Type of memory"),
    }),
    async execute({ content, category }) {
      // Check for duplicates (avoid saving very similar memories)
      const existing = await db
        .select()
        .from(schema.memories)
        .where(eq(schema.memories.userId, userId));

      const safeContent = (content ?? "").toLowerCase();
      const isDuplicate = existing.some((m) =>
        (m.content ?? "").toLowerCase().includes(safeContent.slice(0, 30))
      );

      if (isDuplicate) {
        return { success: false, reason: "Similar memory already exists" };
      }

      const [mem] = await withRetry(() =>
        db.insert(schema.memories)
          .values({ userId, content, category, source: "ai" })
          .returning()
      );

      return {
        success: true,
        memory: mem,
        message: `Remembered: ${content}`,
      };
    },
  });

export const getMemories = (userId: string) =>
  tool({
    description:
      "Retrieve all memories about the user. Use at the start of conversations to personalize responses, or when user asks 'what do you remember about me'.",
    inputSchema: z.object({}),
    async execute() {
      const mems = await db
        .select()
        .from(schema.memories)
        .where(eq(schema.memories.userId, userId));

      return {
        count: mems.length,
        memories: mems.map((m) => ({
          id: m.id,
          content: m.content,
          category: m.category,
          isPinned: m.isPinned,
          source: m.source,
          createdAt: m.createdAt,
        })),
      };
    },
  });

export const deleteMemory = (userId: string) =>
  tool({
    description:
      "Delete a specific memory. Use when user asks to forget something specific.",
    inputSchema: z.object({
      memoryId: z.string().describe("The ID of the memory to delete"),
    }),
    async execute({ memoryId }) {
      const mems = await db
        .select()
        .from(schema.memories)
        .where(eq(schema.memories.id, memoryId));
      if (!mems[0] || mems[0].userId !== userId) {
        return { success: false, error: "Memory not found" };
      }
      await withRetry(() =>
        db.delete(schema.memories).where(eq(schema.memories.id, memoryId))
      );
      return { success: true, message: "Memory deleted" };
    },
  });
