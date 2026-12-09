if (navigator.userAgent.includes("Firefox")) {
  Object.defineProperty(globalThis, "crossOriginIsolated", {
    value: true,
    writable: false,
  });
}

// blocklist by s16 and swium - blocklist by s16 and swium - blocklist by s16 and swium - blocklist by s16 and swium - blocklist by s16 and swium

importScripts("/sail/scram/scramjet.all.v2.js");

// Take over from any older worker straight away so it never reads stale data.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

const CONFIG = {
  blocked: [
    "youtube.com/get_video_info?*adformat=*",
    "youtube.com/api/stats/ads/*",
    "youtube.com/pagead/*",
    ".facebook.com/ads/*",
    ".facebook.com/tr/*",
    ".fbcdn.net/ads/*",
    "graph.facebook.com/ads/*",
    "ads-api.twitter.com/*",
    "analytics.twitter.com/*",
    ".twitter.com/i/ads/*",
    ".ads.yahoo.com",
    ".advertising.com",
    ".adtechus.com",
    ".oath.com",
    ".verizonmedia.com",
    ".amazon-adsystem.com",
    "aax.amazon-adsystem.com/*",
    "c.amazon-adsystem.com/*",
    ".adnxs.com",
    ".adnxs-simple.com",
    "ab.adnxs.com/*",
    ".rubiconproject.com",
    ".magnite.com",
    ".pubmatic.com",
    "ads.pubmatic.com/*",
    ".criteo.com",
    "bidder.criteo.com/*",
    "static.criteo.net/*",
    ".openx.net",
    ".openx.com",
    ".indexexchange.com",
    ".casalemedia.com",
    ".adcolony.com",
    ".chartboost.com",
    ".unityads.unity3d.com",
    ".inmobiweb.com",
    ".tapjoy.com",
    ".applovin.com",
    ".vungle.com",
    ".ironsrc.com",
    ".fyber.com",
    ".smaato.net",
    ".supersoniads.com",
    ".startappservice.com",
    ".airpush.com",
    ".outbrain.com",
    ".taboola.com",
    ".revcontent.com",
    ".zedo.com",
    ".mgid.com",
    "*/ads/*",
    "*/adserver/*",
    "*/adclick/*",
    "*/banner_ads/*",
    "*/tracking/ads/*",
    "*/partnerads/*",
  ]
};

/** @type {{ origin: string, html: string, css: string, js: string } | undefined} */
let playgroundData;

/**
 * Glob -> regex body ("*" = anything except "/", "**" = anything).
 * @param {string} pattern
 * @returns {string}
 */
function globToSource(pattern) {
  return pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "\u0000")
    .replace(/\*/g, "[^/]*")
    .replace(/\u0000/g, ".*");
}

// Compile every blocklist pattern once at startup instead of on every request.
// - ".example.com"  matches example.com and every subdomain
// - "*/ads/*"       (no host) matches that path on any host
// - a trailing "/*" matches everything below that path
// Patterns that rely on the query string are skipped: only pathname is tested.
const COMPILED_BLOCKS = CONFIG.blocked
  .filter((p) => !p.includes("?"))
  .map((raw) => {
    let pattern = raw.startsWith("*") ? raw.substring(1) : raw;
    const slash = pattern.indexOf("/");
    const hostPart = slash === -1 ? pattern : pattern.slice(0, slash);
    const pathPart = slash === -1 ? null : pattern.slice(slash);

    let host = null;
    if (hostPart) {
      host = hostPart.startsWith(".")
        ? new RegExp(`(^|\\.)${globToSource(hostPart.slice(1))}$`)
        : new RegExp(`^${globToSource(hostPart)}$`);
    }
    let path = null;
    if (pathPart) {
      const body = pathPart.endsWith("/*")
        ? `${globToSource(pathPart.slice(0, -2))}(/.*)?`
        : globToSource(pathPart);
      path = new RegExp(`^${body}$`);
    }
    return { host, path };
  })
  // A pattern with neither host nor path would block everything.
  .filter((b) => b.host || b.path);

/**
 * @param {string} hostname
 * @param {string} pathname
 * @returns {boolean}
 */
function isBlocked(hostname, pathname) {
  return COMPILED_BLOCKS.some(
    (b) =>
      (b.host === null || b.host.test(hostname)) &&
      (b.path === null || b.path.test(pathname)),
  );
}


/**
 * @param {FetchEvent} event
 * @returns {Promise<Response>}
 */
async function handleRequest(event) {
  await scramjet.loadConfig();

  if (scramjet.route(event)) {
    const response = await scramjet.fetch(event);
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("text/html")) {
      // Scramjet rewrites the HTML, so the upstream content-length is stale.
      // Drop it and pass the body straight through: the browser can start
      // parsing/rendering immediately instead of waiting for the whole page.
      const newHeaders = new Headers(response.headers);
      newHeaders.delete("content-length");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders,
      });
    }

    return response;
  }

  return fetch(event.request);
}

self.addEventListener("fetch", (event) => {
  // Anything outside the proxy prefix (scramjet/libcurl assets etc.) goes
  // straight to the network/HTTP cache without a service-worker round trip.
  if (!event.request.url.includes("/sail/go/")) return;

  event.respondWith(handleRequest(event));
});

self.addEventListener("message", ({ data }) => {
  if (data.type === "playgroundData") {
    playgroundData = data;
  }
});

scramjet.addEventListener("request", (e) => {
  if (isBlocked(e.url.hostname, e.url.pathname)) {
    e.response = new Response("Site Blocked", { status: 403 });
    return;
  }

  if (playgroundData && e.url.href.startsWith(playgroundData.origin)) {
    const routes = {
      "/": { content: playgroundData.html, type: "text/html" },
      "/style.css": { content: playgroundData.css, type: "text/css" },
      "/script.js": {
        content: playgroundData.js,
        type: "application/javascript",
      },
    };

    const route = routes[e.url.pathname];

    if (route) {
      let content = route.content;

      const headers = { "content-type": route.type };
      e.response = new Response(content, { headers });
      e.response.rawHeaders = headers;
      e.response.rawResponse = {
        body: e.response.body,
        headers: headers,
        status: e.response.status,
        statusText: e.response.statusText,
      };
      e.response.finalURL = e.url.toString();
    } else {
      e.response = new Response("empty response", { headers: {} });
    }
  }
});