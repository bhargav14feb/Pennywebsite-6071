/**
 * Proxy server on port 4300:
 *  - /api/* → Hono API on port 4200 (Vite dev server)
 *  - everything else → Metro/Expo on port 4301
 */
const http = require("http");
const httpProxy = require("http-proxy");

const API_TARGET = "http://localhost:4200";
const METRO_TARGET = "http://localhost:4301";

const proxy = httpProxy.createProxyServer({ ws: true });

proxy.on("error", (err, req, res) => {
  console.error("[proxy error]", err.message);
  if (res && !res.headersSent) {
    res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("Proxy error: " + err.message);
  }
});

const server = http.createServer((req, res) => {
  const url = req.url || "";
  if (url.startsWith("/api/")) {
    proxy.web(req, res, { target: API_TARGET, changeOrigin: true });
  } else {
    proxy.web(req, res, { target: METRO_TARGET, changeOrigin: true });
  }
});

// Proxy websockets (Metro HMR)
server.on("upgrade", (req, socket, head) => {
  const url = req.url || "";
  if (url.startsWith("/api/")) {
    proxy.ws(req, socket, head, { target: API_TARGET, changeOrigin: true });
  } else {
    proxy.ws(req, socket, head, { target: METRO_TARGET, changeOrigin: true });
  }
});

server.listen(4300, () => {
  console.log("[proxy] listening on :4300");
  console.log("[proxy]  /api/* → :4200 (Hono API)");
  console.log("[proxy]  /*     → :4301 (Metro/Expo)");
});
