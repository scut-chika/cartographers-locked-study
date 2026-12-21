/**
 * serve.ts — a tiny static server for playing the game locally.
 *
 * The game is plain static files, but browsers refuse ES modules loaded
 * from file://, so serve game/ over HTTP instead:
 *
 *   node serve.ts            # http://localhost:8080
 *   node serve.ts --port 9000
 *
 * Node 22 standard library only. Serves files under game/ and nothing
 * else; development convenience, not a public web server.
 */

import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const gameRoot: string = resolve(fileURLToPath(new URL("./game", import.meta.url)));

const args: string[] = process.argv.slice(2);
const portFlagIndex: number = args.indexOf("--port");
const requestedPort: number = portFlagIndex === -1 ? 8080 : Number(args[portFlagIndex + 1]);
const port: number = Number.isInteger(requestedPort) && requestedPort > 0 && requestedPort < 65536 ? requestedPort : 8080;

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const server = createServer((request, response) => {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("bad request");
    return;
  }
  if (pathname.endsWith("/")) pathname += "index.html";
  const filePath: string = resolve(join(gameRoot, normalize(pathname)));
  if (filePath !== gameRoot && !filePath.startsWith(gameRoot + sep)) {
    response.writeHead(403).end("forbidden");
    return;
  }
  let size: number;
  try {
    const stats = statSync(filePath);
    if (!stats.isFile()) throw new Error("not a file");
    size = stats.size;
  } catch {
    response.writeHead(404).end("not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": MIME_TYPES[extname(filePath).toLowerCase()] ?? "application/octet-stream",
    "Content-Length": size,
  });
  createReadStream(filePath).pipe(response);
});

server.listen(port, () => {
  console.log("The Cartographer's Locked Study — serving game/ at http://localhost:" + port);
});
