/**
 * Local ops dashboard. Binds to 127.0.0.1 only. Never part of the site build.
 * Read-only: it inspects automations and public site markers.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectStatus } from "./collect.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.OPS_PORT ?? 8790);
const allowedHosts = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const INDEX = path.join(here, "web/index.html");

let cache: { at: number; body: string } | null = null;
const CACHE_MS = 4000;

async function statusJson(): Promise<string> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.body;
  const snapshot = await collectStatus();
  const body = JSON.stringify(snapshot);
  cache = { at: Date.now(), body };
  return body;
}

const server = http.createServer(async (req, res) => {
  if (!allowedHosts.has(req.headers.host ?? "")) {
    res.writeHead(403).end("Forbidden host");
    return;
  }
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  if (url.pathname === "/api/status") {
    try {
      const body = await statusJson();
      res
        .writeHead(200, {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
        })
        .end(body);
    } catch (error) {
      console.error(error);
      res.writeHead(500, { "content-type": "application/json" }).end(
        JSON.stringify({
          error: error instanceof Error ? error.message : "status failed",
        }),
      );
    }
    return;
  }
  if (url.pathname === "/" || url.pathname === "/index.html") {
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    });
    fs.createReadStream(INDEX).pipe(res);
    return;
  }
  res.writeHead(404).end("Not found");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `Beema ops status: http://127.0.0.1:${PORT}  (local only, read-only)`,
  );
});
