import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema";

function makeClient() {
  return createClient({
    url: process.env.DATABASE_URL!,
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
}

let client = makeClient();
export let db = drizzle(client, { schema });

/**
 * Retry a DB operation up to 3 times on transient connection errors (ECONNRESET, ETIMEDOUT, etc.)
 * Recreates the libsql client on connection failure so the next attempt gets a fresh socket.
 */
export async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err: any) {
      const isConnErr =
        err?.code === "ECONNRESET" ||
        err?.code === "ETIMEDOUT" ||
        err?.code === "ECONNREFUSED" ||
        err?.cause?.code === "ECONNRESET" ||
        err?.cause?.code === "ETIMEDOUT" ||
        String(err?.message ?? "").includes("ECONNRESET") ||
        String(err?.message ?? "").includes("ETIMEDOUT") ||
        String(err?.message ?? "").includes("fetch failed");

      if (isConnErr && i < attempts - 1) {
        console.warn(`[db] Connection error (attempt ${i + 1}/${attempts}), recreating client...`, err?.code ?? err?.message);
        // Recreate client for next attempt
        client = makeClient();
        db = drizzle(client, { schema });
        await new Promise(r => setTimeout(r, 300 * (i + 1))); // backoff
        continue;
      }
      throw err;
    }
  }
  throw new Error("withRetry: unreachable");
}
