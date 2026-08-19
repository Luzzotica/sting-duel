/** Static desert-night backdrop. Everything here is deterministic so the sky
 *  doesn't reshuffle itself between frames. */

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rng = mulberry32(0x5c04710)
const STARS = Array.from({ length: 160 }, () => ({
  x: rng(),
  y: rng() * 0.62,
  r: 0.4 + rng() * 1.3,
  tw: rng() * Math.PI * 2,
  a: 0.25 + rng() * 0.6,
}))
const GRIT = Array.from({ length: 220 }, () => ({ x: rng(), y: rng(), r: 0.5 + rng() * 1.6, a: 0.05 + rng() * 0.14 }))

function dune(ctx: CanvasRenderingContext2D, w: number, base: number, amp: number, freq: number, phase: number, fill: string) {
  ctx.beginPath()
  ctx.moveTo(0, base)
  for (let x = 0; x <= w; x += 12) {
    const t = x / w
    const y = base - Math.sin(t * Math.PI * freq + phase) * amp - Math.sin(t * Math.PI * freq * 2.7 + phase * 1.9) * amp * 0.35
    ctx.lineTo(x, y)
  }
  ctx.lineTo(w, base + 400)
  ctx.lineTo(0, base + 400)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
}

export function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number, ground: number, t: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, ground)
  sky.addColorStop(0, '#05040f')
  sky.addColorStop(0.45, '#140d2b')
  sky.addColorStop(0.78, '#35163f')
  sky.addColorStop(1, '#6b2740')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, ground)

  for (const s of STARS) {
    const a = s.a * (0.55 + 0.45 * Math.sin(t * 1.6 + s.tw))
    ctx.globalAlpha = a
    ctx.fillStyle = '#dfe8ff'
    ctx.beginPath()
    ctx.arc(s.x * w, s.y * ground, s.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Moon, low and huge, doing all the rim-lighting work.
  const mx = w * 0.82
  const my = ground * 0.3
  const mr = Math.min(w, h) * 0.075
  const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 7)
  halo.addColorStop(0, 'rgba(255,232,196,0.20)')
  halo.addColorStop(0.35, 'rgba(255,200,160,0.06)')
  halo.addColorStop(1, 'rgba(255,180,140,0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, ground)
  ctx.fillStyle = '#ffeccd'
  ctx.beginPath()
  ctx.arc(mx, my, mr, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(190,160,130,0.20)'
  ctx.beginPath()
  ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.2, 0, Math.PI * 2)
  ctx.arc(mx + mr * 0.32, my + mr * 0.25, mr * 0.14, 0, Math.PI * 2)
  ctx.arc(mx + mr * 0.05, my + mr * 0.5, mr * 0.1, 0, Math.PI * 2)
  ctx.fill()

  dune(ctx, w, ground + 4, h * 0.055, 2.2, 0.6, '#2a1130')
  dune(ctx, w, ground + 14, h * 0.035, 3.4, 2.4, '#1e0c26')

  const sand = ctx.createLinearGradient(0, ground, 0, h)
  sand.addColorStop(0, '#33152f')
  sand.addColorStop(0.35, '#22102400')
  ctx.fillStyle = '#1b0c1f'
  ctx.fillRect(0, ground, w, h - ground)
  ctx.fillStyle = sand
  ctx.fillRect(0, ground, w, h - ground)

  ctx.fillStyle = '#ffd9b0'
  for (const g of GRIT) {
    ctx.globalAlpha = g.a
    ctx.beginPath()
    ctx.arc(g.x * w, ground + g.y * (h - ground), g.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Horizon rim so the creatures have something to stand against.
  ctx.strokeStyle = 'rgba(255,190,150,0.16)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, ground + 0.5)
  ctx.lineTo(w, ground + 0.5)
  ctx.stroke()
}

/** Soft contact shadow under a creature. */
export function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha = 0.42) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx)
  g.addColorStop(0, `rgba(0,0,0,${alpha})`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, ry / rx)
  ctx.translate(-x, -y)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, rx, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
