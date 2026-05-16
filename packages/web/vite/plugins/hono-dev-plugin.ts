import type { Plugin, ViteDevServer } from "vite";
import type { IncomingMessage, ServerResponse } from "http";

export default function honoDevPlugin(): Plugin {
  return {
    name: "hono-dev-server",
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        if (!req.url?.startsWith("/api")) return next();

        try {
          const request = await toWebRequest(req);
          const app = await loadApp(server);
          const response: Response = await app.fetch(request);

          res.statusCode = response.status;
          response.headers.forEach((value: string, key: string) => {
            // Skip content-encoding — Node will handle it
            if (key.toLowerCase() === "content-encoding") return;
            res.setHeader(key, value);
          });

          // ── Streaming response (SSE / AI streams) ──────────────────
          // NEVER buffer with arrayBuffer() — that hangs forever on streams.
          // Pipe the ReadableStream directly into the Node response.
          if (response.body) {
            const reader = response.body.getReader();
            const pump = async () => {
              try {
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) { res.end(); break; }
                  if (!res.write(value)) {
                    // Backpressure — wait for drain
                    await new Promise<void>((resolve) => res.once("drain", resolve));
                  }
                }
              } catch (err) {
                // Client disconnected or stream aborted — not an error
                try { reader.cancel(); } catch {}
                if (!res.writableEnded) res.end();
              }
            };
            // Handle client disconnect
            req.on("close", () => { try { reader.cancel(); } catch {} });
            pump();
          } else {
            // No body (e.g. 204 No Content)
            res.end();
          }
        } catch (err) {
          server.ssrFixStacktrace(err as Error);
          console.error("[hono-dev]", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
          }
          if (!res.writableEnded) {
            res.end(JSON.stringify({ error: "Internal Server Error" }));
          }
        }
      });
    },
  };
}

async function loadApp(server: ViteDevServer) {
  const mod = await server.ssrLoadModule("/src/api/index.ts");
  return mod.default;
}

function toWebRequest(req: IncomingMessage): Promise<Request> {
  return new Promise((resolve, reject) => {
    const host = req.headers.host || "localhost";
    const url = new URL(req.url!, `http://${host}`);
    const headers = new Headers();
    for (const [key, val] of Object.entries(req.headers)) {
      if (val) headers.set(key, Array.isArray(val) ? val.join(", ") : val);
    }

    const hasBody = req.method !== "GET" && req.method !== "HEAD";
    if (!hasBody) {
      resolve(new Request(url, { method: req.method, headers }));
      return;
    }

    // Collect body chunks
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      resolve(
        new Request(url, {
          method: req.method,
          headers,
          body: body.length > 0 ? body : null,
        })
      );
    });
    req.on("error", reject);
  });
}
