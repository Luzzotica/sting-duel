# Sting — a scorpion duel

A timing game. You are a scorpion; six things in the desert want you dead. Each
duel is a strike meter: a marker sweeps a track, and you get one lunge to land
it in the right band before the other animal loses patience.

React 19 + Vite + TypeScript. No assets — every creature is drawn procedurally
on a canvas.

## How it works

- **SPACE** (or click) lunges. Land the marker in the **green band** to sting,
  the **gold core** for a critical.
- **Red guard bands** are worse than empty track — hitting one costs more HP
  than missing.
- The **threat bar** fills the whole time. When it tops out the opponent bites
  you, so hesitating has a price.
- Landing clean stings builds a **chain multiplier** and fills the **venom
  gland**. At full, **E** loads it: the marker slows, the sting band widens, and
  the next lunge does triple damage. It is spent whether or not it connects.
- Six opponents, each turning a different screw — the cricket only tests the
  basic read, the camel spider adds a guard band, the centipede makes the bands
  drift, the grasshopper mouse makes the marker reverse without warning, and the
  rival scorpion runs all of it at once. **R** restarts a run at any time.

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
index.html               document shell + title
src/main.tsx             React root
src/App.tsx              mounts the game
src/Game.tsx             canvas host: rAF loop, input, overlay screens
src/game/types.ts        state and opponent shapes
src/game/opponents.ts    the six-rung ladder + damage constants
src/game/engine.ts       duel state machine — bands, strikes, threat, scoring
src/game/render/scene.ts   desert-night backdrop
src/game/render/creatures.ts  procedural scorpion and opponents
src/game/render/hud.ts     bars, strike track, damage numbers
src/game/render/index.ts   frame composition + hit effects
src/index.css            overlay screens (title, round, game over)
vite.config.ts           port 3073 + the tunnel host allow-list
```

## Sibling projects

`p1`–`p5` in `~/games` are the same shape, each on its own port and subdomain:
p1 → 3070, p2 → 3071, p3 → 3072, p4 → 3073, p5 → 3074.
