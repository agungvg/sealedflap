import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const port = Number(process.env.PORT ?? 4173);
createServer(async (req, res) => {
  const path = req.url === "/" ? "web/index.html" : `web${req.url}`;
  try {
    const body = await readFile(new URL(`../${path}`, import.meta.url));
    res.writeHead(200, { "content-type": path.endsWith(".svg") ? "image/svg+xml" : "text/html; charset=utf-8" });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(port, () => console.log(`http://localhost:${port}`));
