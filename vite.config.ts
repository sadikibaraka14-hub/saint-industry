import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, type Plugin } from "vite";

async function readBody(req: IncomingMessage): Promise<Buffer | undefined> {
  if (req.method === "GET" || req.method === "HEAD") return undefined;
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

function toRequest(req: IncomingMessage, body?: Buffer): Request {
  const host = req.headers.host ?? "127.0.0.1";
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(","));
  }
  return new Request(`http://${host}${req.url ?? "/"}`, {
    method: req.method,
    headers,
    body,
  });
}

async function writeResponse(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}

function saintApi(): Plugin {
  const attach = (server: { middlewares: { use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void }; ssrLoadModule: (url: string) => Promise<Record<string, unknown>> }) => {
    server.middlewares.use((req, res, next) => {
      const path = req.url?.split("?")[0] ?? "";
      if (!path.startsWith("/api/")) {
        next();
        return;
      }
      void (async () => {
        try {
          const modulePath = path === "/api/waitlist/count" ? "/api/waitlist/count.ts" : path === "/api/waitlist" ? "/api/waitlist.ts" : "";
          if (!modulePath) {
            res.statusCode = 404;
            res.end("Not found");
            return;
          }
          const mod = await server.ssrLoadModule(modulePath);
          const handler = mod[req.method ?? "GET"];
          if (typeof handler !== "function") {
            res.statusCode = 405;
            res.end("Method not allowed");
            return;
          }
          const body = await readBody(req);
          const response = await (handler as (request: Request) => Promise<Response>)(toRequest(req, body));
          await writeResponse(res, response);
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ error: "server_error" }));
          console.error(error);
        }
      })();
    });
  };

  return {
    name: "saint-api",
    configureServer: attach,
    configurePreviewServer: attach,
  };
}

export default defineConfig({
  base: "./",
  plugins: [saintApi()],
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
  build: {
    target: "es2022",
    sourcemap: false,
  },
});