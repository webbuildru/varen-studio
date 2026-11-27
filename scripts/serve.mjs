import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";

const root = resolve("out");
const port = Number(process.env.VAREN_PORT ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".js": "application/javascript",
  ".css": "text/css",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".ico": "image/x-icon",
};

const server = createServer(async (req, res) => {
  let location;
  let code = 200;
  try {
    const { pathname } = new URL(req.url, "http://127.0.0.1");
    location = resolve(root, `.${decodeURIComponent(pathname)}`);
    if (location !== root && !location.startsWith(root + sep))
      throw new Error("Invalid path");
    if ((await stat(location)).isDirectory())
      location = resolve(location, "index.html");
    if (!(await stat(location)).isFile()) throw new Error("Invalid file");
  } catch {
    code = 404;
    location = resolve(root, "404.html");
  }
  res.writeHead(code, {
    "Content-Type": types[extname(location)] ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(location)
    .on("error", () => res.end())
    .pipe(res);
});
server.listen(port, "127.0.0.1", () =>
  process.stdout.write(`VAREN STUDIO listening at http://127.0.0.1:${port}/\n`),
);
