import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";

const portArgIndex = process.argv.findIndex((arg) => arg === "--port");
const preferredPort =
  portArgIndex >= 0 ? Number(process.argv[portArgIndex + 1]) : Number(process.env.PORT ?? 4173);
const shouldUseExactPort = portArgIndex >= 0 || Boolean(process.env.PORT);
const root = resolve("dist");

const mimeTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".json", "application/json; charset=utf-8"],
  [".map", "application/json; charset=utf-8"],
  [".xml", "application/xml; charset=utf-8"],
  [".txt", "text/plain; charset=utf-8"],
]);

const server = createServer(async (request, response) => {
  const rawPath = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  const safePath = rawPath === "/" ? "/index.html" : rawPath;
  const candidates = [
    safePath,
    `${safePath}.html`,
    join(safePath, "index.html"),
  ].map((candidate) => resolve(join(root, candidate)));

  try {
    for (const filePath of candidates) {
      if (!filePath.startsWith(root)) {
        response.writeHead(403);
        response.end("Forbidden");
        return;
      }
      try {
        const info = await stat(filePath);
        if (!info.isFile()) continue;
        response.writeHead(200, {
          "content-type": mimeTypes.get(extname(filePath)) ?? "application/octet-stream",
        });
        createReadStream(filePath).pipe(response);
        return;
      } catch {
        // Try the next static-file candidate.
      }
    }
    throw new Error("Not found");
  } catch {
    try {
      const html = await readFile(join(root, "index.html"));
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end(html);
    } catch {
      response.writeHead(404);
      response.end("Not found");
    }
  }
});

const listen = (port) => {
  server.once("error", (error) => {
    if (error.code === "EADDRINUSE" && !shouldUseExactPort && port < preferredPort + 20) {
      console.warn(`Port ${port} is busy. Trying ${port + 1}...`);
      listen(port + 1);
      return;
    }

    throw error;
  });

  const host = process.env.HOST ?? "0.0.0.0";
  server.listen(port, host, () => {
    console.log(`Serving dist at http://${host}:${port}`);
  });
};

listen(preferredPort);
