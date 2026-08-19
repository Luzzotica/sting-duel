# P4 — untitled game

An empty React game workspace: React 19 + Vite + TypeScript. The scaffold runs,
serves, typechecks and builds — the game itself is still to be written.

## Run locally

```bash
npm install
npm run dev        # http://127.0.0.1:3073
npm run build      # typecheck + production bundle into dist/
npm run preview    # serve dist/ on the same port
```

Port 3073 is fixed (`strictPort`) because the public subdomain points at it.

## Public URL

Served at **https://p4game.luzz.k2.dev** through the K2 Connect tunnel:

```bash
k2 publish subdomain create p4game --target localhost:3073   # first time
k2 publish subdomain point  p4game --target localhost:3073   # repoint later
k2 publish subdomain list
```

This subdomain is live. Nested subdomains need an active Pro plan on the K2
Connect account (https://k2.dev/dashboard) — `create` and `point` both fail
without it. After `create` succeeds the edge still answers `404 Unknown
subdomain` for ~20–30s until the local daemon refreshes its routing map; check
with `k2 tunnel subdomains` rather than assuming the create failed.
`vite.config.ts` allow-lists `*.luzz.k2.dev`, so the dev and preview servers
accept the tunnelled Host header. HMR over the tunnel is unreliable (the
WebSocket upgrade doesn't proxy) — refresh manually when developing through the
public URL.

## Layout

```
index.html          document shell + title
src/main.tsx        React root
src/App.tsx         the placeholder screen — replace this with the game
src/Backdrop.tsx    animated grid; proves canvas + rAF + DPR resize work
src/index.css       styling
vite.config.ts      port 3073 + the tunnel host allow-list
```

## Sibling projects

`p1`–`p5` in `~/games` are the same shape, each on its own port and subdomain:
p1 → 3070, p2 → 3071, p3 → 3072, p4 → 3073, p5 → 3074.
