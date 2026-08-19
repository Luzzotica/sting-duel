import type { GameState, Result } from '../types'
import { drawOpponent, drawScorpion, PLAYER_PALETTE } from './creatures'
import { computeLayout, drawHud, type Layout } from './hud'
import { drawScene, drawShadow } from './scene'

export { computeLayout }
export type { Layout }

export function draw(ctx: CanvasRenderingContext2D, s: GameState, L: Layout) {
  ctx.save()
  if (s.shake > 0.2) {
    const k = s.shake
    ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k)
  }

  drawScene(ctx, L.w, L.h, L.ground, s.time)

  const opp = s.opp
  const oppScale = L.oppScale * (opp.art === 'scorpion' ? 1.22 : 1)
  drawShadow(ctx, L.oppX, L.oppY, 130 * oppScale, 26 * oppScale)
  drawShadow(ctx, L.playerX, L.playerY, 130 * L.playerScale, 26 * L.playerScale)

  // Opponent, mirrored so it faces the player.
  ctx.save()
  ctx.translate(L.oppX + s.oppRecoil * 26, L.oppY)
  ctx.scale(-oppScale, oppScale)
  drawOpponent(
    ctx,
    opp.art,
    { t: s.time, flash: s.oppFlash, lash: 0, venom: false },
    opp.tint,
    opp.accent,
  )
  ctx.restore()

  ctx.save()
  ctx.translate(L.playerX - s.playerRecoil * 22 + s.lash * 18, L.playerY)
  ctx.scale(L.playerScale, L.playerScale)
  drawScorpion(ctx, { t: s.time, flash: s.playerFlash, lash: s.lash, venom: s.envenomed }, PLAYER_PALETTE)
  ctx.restore()

  if (s.phase === 'fight' || s.phase === 'round') drawHud(ctx, s, L)

  ctx.restore()

  // Vignette, then a red wash when something bit you.
  const vig = ctx.createRadialGradient(L.w / 2, L.h * 0.5, Math.min(L.w, L.h) * 0.3, L.w / 2, L.h * 0.5, Math.max(L.w, L.h) * 0.75)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(0,0,0,0.65)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, L.w, L.h)

  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,60,80,${(s.flash * 0.28).toFixed(3)})`
    ctx.fillRect(0, 0, L.w, L.h)
  }
}

function burst(s: GameState, x: number, y: number, n: number, color: string, power: number) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2
    const v = power * (0.35 + Math.random())
    s.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - power * 0.35,
      life: 0.45 + Math.random() * 0.6,
      max: 1.05,
      color,
      size: 1.6 + Math.random() * 3.4,
      gravity: 620,
    })
  }
}

function floater(s: GameState, x: number, y: number, text: string, color: string, size: number) {
  s.floaters.push({ x, y, vy: -70, life: 1.05, max: 1.05, text, color, size })
}

/** Called by the host after a strike resolves — it owns the screen geometry. */
export function spawnStrikeFx(s: GameState, L: Layout, result: Result) {
  const x = L.oppX
  const y = L.oppY - 60 * L.oppScale
  if (result === 'crit') {
    burst(s, x, y, 40, '#ffcf4d', 320)
    burst(s, x, y, 22, '#8bff5a', 260)
    floater(s, x, y - 40, `${s.lastDamage}`, '#ffcf4d', 40)
    floater(s, x, y - 78, 'CRITICAL', '#ffcf4d', 18)
  } else if (result === 'hit') {
    burst(s, x, y, 24, '#8bff5a', 240)
    floater(s, x, y - 40, `${s.lastDamage}`, '#c6ff9e', 32)
  } else if (result === 'graze') {
    burst(s, x, y, 10, '#9fe8c0', 160)
    floater(s, x, y - 40, `${s.lastDamage}`, '#9fe8c0', 24)
  } else {
    const px = L.playerX
    const py = L.playerY - 60 * L.playerScale
    burst(s, px, py, result === 'guarded' ? 26 : 14, '#ff4d5e', 240)
    if (s.lastDamage > 0) floater(s, px, py - 40, `-${s.lastDamage}`, '#ff8090', 28)
    floater(s, px, py - (s.lastDamage > 0 ? 76 : 40), result === 'guarded' ? 'BLOCKED' : 'MISS', '#ff8090', 17)
  }
}

export function spawnBiteFx(s: GameState, L: Layout) {
  const x = L.playerX
  const y = L.playerY - 60 * L.playerScale
  burst(s, x, y, 30, '#ff4d5e', 280)
  floater(s, x, y - 40, `-${s.lastDamage}`, '#ff8090', 34)
}
