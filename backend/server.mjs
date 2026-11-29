// Referee backend. The Crew gateway launches it as a subprocess and proxies
// /apps/necronomicon-crew/api/* to it. Configuration comes from the environment:
//   NECRONOMICON_HOME  built checkout of github.com/rmonsur/necronomicon (default ../necronomicon)
//   NECRONOMICON_ROOT  project whose state is refereed (default: NECRONOMICON_HOME)
//   PORT               listen port (the gateway assigns it when "port" is "auto")
import { createServer } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readState } from "./state.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const necroHome = resolve(process.env.NECRONOMICON_HOME ?? resolve(here, "../../necronomicon"));
const rootFor = () => resolve(process.env.NECRONOMICON_ROOT ?? necroHome);
const port = Number(process.env.PORT ?? process.env.APP_PORT ?? 0);

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

export const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (req.method !== "GET") return send(res, 405, { error: "read-only app" });
  if (url.pathname === "/health") return send(res, 200, { ok: true });
  if (url.pathname.endsWith("/api/state") || url.pathname === "/state") {
    try {
      return send(res, 200, await readState(necroHome, rootFor(), { refresh: url.searchParams.get("refresh") === "1" }));
    } catch (error) {
      return send(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return send(res, 404, { error: "not found" });
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(port, "127.0.0.1", () => {
    console.log(`necronomicon-crew backend on http://127.0.0.1:${server.address().port} (root ${rootFor()})`);
  });
}
