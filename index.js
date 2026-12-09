import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as wispPkg from "@mercuryworkshop/wisp-js/server";
import compression from "compression";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_DIR = path.join(__dirname, "static");
const PORT = Number(process.env.PORT) || 8080;

// ---- Wisp (the websocket tunnel every proxied request goes through) -------
const wisp = wispPkg.server;
try {
  // Per-packet logging is surprisingly expensive under load.
  if (wispPkg.logging) wispPkg.logging.set_level(wispPkg.logging.NONE);
  Object.assign(wisp.options, {
    allow_udp_streams: false,
    // Ask for IPv4 first: some hosts and home networks answer with an IPv6 address
    // they cannot reach, which makes every proxied page fail.
    dns_result_order: "ipv4first",
  });
} catch (err) {
  console.warn("Could not apply wisp options:", err.message);
}

// ---- HTTP -----------------------------------------------------------------
const app = express();
app.disable("x-powered-by");
app.use(compression()); // wasm + js bundles shrink 3-4x

app.get("/check", (_req, res) => res.status(200).send("OK"));

app.use(
  express.static(STATIC_DIR, {
    extensions: ["html", "htm"],
    index: "index.html",
    etag: true,
    setHeaders(res, filePath) {
      const rel = path.relative(STATIC_DIR, filePath).split(path.sep).join("/");
      if (rel === "sail/sw.js") {
        // The service worker itself must always be revalidated or updates never land.
        res.setHeader("Cache-Control", "no-cache");
      } else if (rel.startsWith("sail/")) {
        // Big, rarely-changing proxy engine files (libcurl ~2MB, scramjet wasm...).
        res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
      } else if (/\.(html?|json)$/i.test(rel)) {
        res.setHeader("Cache-Control", "no-cache"); // cheap 304s via ETag
      } else {
        res.setHeader("Cache-Control", "public, max-age=3600");
      }
    },
  }),
);

app.use((_req, res) => {
  // dotfiles: "allow" so the page still loads when the app sits in a folder
  // whose path has a dot segment (for example ~/.config on a local machine).
  res.status(404).sendFile(path.join(STATIC_DIR, "404.html"), { dotfiles: "allow" });
});

const server = http.createServer(app);

// Don't let Nagle's algorithm batch up small tunnel frames.
server.on("connection", (socket) => socket.setNoDelay(true));
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

server.on("upgrade", (req, socket, head) => {
  // A dropped client must never take the whole server down.
  socket.on("error", () => {});
  const pathname = (req.url || "").split("?")[0];
  if (pathname === "/wisp/" || pathname === "/wisp" || pathname.endsWith("/wisp/")) {
    socket.setNoDelay(true);
    try {
      wisp.routeRequest(req, socket, head);
    } catch (err) {
      console.warn("wisp upgrade failed:", err.message);
      socket.destroy();
    }
  } else {
    socket.destroy();
  }
});

// Tunnel sockets reset constantly in normal use; log and keep serving.
process.on("uncaughtException", (err) => console.warn("uncaughtException:", err?.message || err));
process.on("unhandledRejection", (err) => console.warn("unhandledRejection:", err?.message || err));

// Vercel imports this file as a serverless function: export the app and skip listen().
if (!process.env.VERCEL) {
  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

export default app;
