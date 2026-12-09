# Sams Proxy

Games, movies, live TV, music and a web proxy. No accounts, no logins, no database.

## Run

```bash
npm install
npm start
```

Opens on http://localhost:8080 (set `PORT` to change it).

## How the proxy works

`static/proxy/index.html` starts [Scramjet](https://github.com/MercuryWorkshop/scramjet) as soon as the page loads:

- `static/sail/sw.js` is the Scramjet service worker (scope `/sail/`, proxy prefix `/sail/go/`)
- traffic goes through the libcurl transport over a Wisp websocket at `/wisp/` (served by `index.js`)
- on `*.vercel.app` (no websocket support) it falls back to an external Wisp server; override it any time with `localStorage.custom_wisp_url`

## Local data

Favorites (games, TV), bookmarks, theme, tab cloak and panic key are all stored in your browser's localStorage.

## Hosting (important)

The proxy needs a **Node server with websocket support** (`index.js` serves the site and the `/wisp/` tunnel).

- **Works:** Render (`render.yaml` included, uses the Dockerfile), Railway, Fly.io, a VPS, or your own computer (`npm start`).
- **Netlify / Vercel / GitHub Pages:** only the static pages work. They cannot run the tunnel, so the proxy falls back to a shared third-party Wisp server that may be down. Point at your own with `/proxy/?wisp=wss://YOUR-SERVER/wisp/`.
- If you deploy `static/` to Netlify by drag-and-drop, drag the **`static` folder itself** (not the project folder).

## Host it from this PC

On Windows, run `start-public.cmd`. It downloads `cloudflared` once, starts the server on port 8080 and prints a public `https://….trycloudflare.com` link that also carries the `/wisp/` tunnel. The link works only while this computer is on and the window stays open, and it changes each time you start the script.

## Media

`images/` and `music/` (game thumbnails, album art, songs) are not here, i needa fix ts

