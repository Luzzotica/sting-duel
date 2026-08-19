import { bands, comboMult } from '../engine'
import type { GameState } from '../types'

export interface Layout {
  w: number
  h: number
  ground: number
  playerX: number
  playerY: number
  playerScale: number
  oppX: number
  oppY: number
  oppScale: number
  track: { x: number; y: number; w: number; h: number }
}

export function computeLayout(w: number, h: number): Layout {
  const ground = Math.round(h * 0.68)
  const scale = Math.max(0.5, Math.min(w / 1280, h / 780))
  const trackW = Math.min(760, w * 0.8)
  return {
    w,
    h,
    ground,
    playerX: w * 0.27,
    playerY: ground + h * 0.045,
    playerScale: scale * 0.95,
    oppX: w * 0.74,
    oppY: ground + h * 0.045,
    oppScale: scale * 0.95,
    track: { x: (w - trackW) / 2, y: Math.round(h * 0.855), w: trackW, h: 30 },
  }
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, h / 2, w / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

function bar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frac: number,
  fill: string,
  glow: string,
  rtl = false,
) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  rrect(ctx, x, y, w, h, h / 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 1
  ctx.stroke()
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4)
  if (fw > 0.5) {
    ctx.save()
    ctx.shadowColor = glow
    ctx.shadowBlur = 10
    ctx.fillStyle = fill
    rrect(ctx, rtl ? x + 2 + (w - 4 - fw) : x + 2, y + 2, fw, h - 4, (h - 4) / 2)
    ctx.fill()
    ctx.restore()
  }
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left') {
  ctx.font = `600 ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

function caps(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left') {
  ctx.save()
  ctx.font = `700 ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`
  ctx.textAlign = align
  ctx.fillStyle = color
  const spaced = text.split('').join(' ')
  ctx.fillText(spaced, x, y)
  ctx.restore()
}

const VENOM = '#8bff5a'
const DANGER = '#ff4d5e'
const GOLD = '#ffcf4d'

export function drawHud(ctx: CanvasRenderingContext2D, s: GameState, L: Layout) {
  const pad = Math.max(18, L.w * 0.022)
  const bw = Math.min(300, L.w * 0.27)

  // Player: health, then the venom gland under it.
  caps(ctx, 'YOU', pad, 34, 11, 'rgba(255,255,255,0.5)')
  bar(ctx, pad, 42, bw, 15, s.hp / s.maxHp, s.hp / s.maxHp < 0.3 ? DANGER : '#5ce0a0', '#5ce0a0')
  label(ctx, `${Math.ceil(s.hp)}`, pad + bw + 10, 55, 13, 'rgba(255,255,255,0.6)')
  const venomFull = s.venom >= 100 || s.envenomed
  bar(ctx, pad, 63, bw, 9, s.envenomed ? 1 : s.venom / 100, venomFull ? VENOM : '#4f8f3c', VENOM)
  caps(ctx, s.envenomed ? 'ENVENOMED' : venomFull ? 'VENOM READY — E' : 'VENOM', pad, 87, 10, venomFull ? VENOM : 'rgba(255,255,255,0.4)')

  // Opponent: health, then the threat bar counting down to its bite.
  const ox = L.w - pad - bw
  caps(ctx, s.opp.name.toUpperCase(), L.w - pad, 34, 11, 'rgba(255,255,255,0.5)', 'right')
  bar(ctx, ox, 42, bw, 15, s.oppHp / s.oppMaxHp, s.opp.accent, s.opp.accent, true)
  label(ctx, `${Math.ceil(s.oppHp)}`, ox - 10, 55, 13, 'rgba(255,255,255,0.6)', 'right')
  const hot = s.aggro > 0.72
  bar(ctx, ox, 63, bw, 9, s.aggro, hot ? DANGER : '#c9603f', DANGER, true)
  caps(ctx, hot ? 'ABOUT TO STRIKE' : 'THREAT', L.w - pad, 87, 10, hot ? DANGER : 'rgba(255,255,255,0.4)', 'right')

  // Centre: which rung of the ladder, and the running score.
  caps(ctx, `ROUND ${s.index + 1} / 6`, L.w / 2, 36, 11, 'rgba(255,255,255,0.38)', 'center')
  label(ctx, (s.score + s.roundScore).toLocaleString(), L.w / 2, 66, 26, 'rgba(255,255,255,0.9)', 'center')

  if (s.combo >= 2) {
    const pulse = 1 + Math.sin(s.time * 9) * 0.05
    ctx.save()
    ctx.translate(L.w / 2, 96)
    ctx.scale(pulse, pulse)
    caps(ctx, `${s.combo} CHAIN ×${comboMult(s).toFixed(2)}`, 0, 0, 12, GOLD, 'center')
    ctx.restore()
  }

  drawTrack(ctx, s, L)
  drawFx(ctx, s)
}

function drawTrack(ctx: CanvasRenderingContext2D, s: GameState, L: Layout) {
  const { x, y, w, h } = L.track
  const b = bands(s)
  const frozen = s.action !== 'ready'
  const pos = frozen ? s.markerFrozen : s.marker

  ctx.save()
  if (s.envenomed) {
    ctx.shadowColor = VENOM
    ctx.shadowBlur = 26
  }
  ctx.fillStyle = 'rgba(6,4,12,0.86)'
  rrect(ctx, x - 6, y - 6, w + 12, h + 12, 10)
  ctx.fill()
  ctx.restore()
  ctx.strokeStyle = s.envenomed ? 'rgba(139,255,90,0.55)' : 'rgba(255,255,255,0.16)'
  ctx.lineWidth = 1
  rrect(ctx, x - 6, y - 6, w + 12, h + 12, 10)
  ctx.stroke()

  ctx.save()
  rrect(ctx, x, y, w, h, 5)
  ctx.clip()
  ctx.fillStyle = '#120c1c'
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'
  ctx.lineWidth = 1
  for (let i = 1; i < 20; i++) {
    ctx.beginPath()
    ctx.moveTo(x + (w * i) / 20, y)
    ctx.lineTo(x + (w * i) / 20, y + h)
    ctx.stroke()
  }

  // Guard bands: hitting one is worse than missing entirely.
  for (const g of b.guards) {
    const gx = x + (g.center - g.half) * w
    const gw = g.half * 2 * w
    const grad = ctx.createLinearGradient(0, y, 0, y + h)
    grad.addColorStop(0, 'rgba(255,77,94,0.5)')
    grad.addColorStop(1, 'rgba(255,77,94,0.22)')
    ctx.fillStyle = grad
    ctx.fillRect(gx, y, gw, h)
    ctx.strokeStyle = 'rgba(255,140,150,0.55)'
    ctx.lineWidth = 1
    for (let i = -h; i < gw; i += 7) {
      ctx.beginPath()
      ctx.moveTo(gx + i, y + h)
      ctx.lineTo(gx + i + h, y)
      ctx.stroke()
    }
  }

  // Sting band with a bright crit core.
  const sx = x + (b.sting.center - b.sting.half) * w
  const sw = b.sting.half * 2 * w
  const sg = ctx.createLinearGradient(0, y, 0, y + h)
  sg.addColorStop(0, 'rgba(139,255,90,0.75)')
  sg.addColorStop(1, 'rgba(60,190,120,0.35)')
  ctx.fillStyle = sg
  ctx.fillRect(sx, y, sw, h)
  const cx = x + (b.crit.center - b.crit.half) * w
  const cw = b.crit.half * 2 * w
  ctx.save()
  ctx.shadowColor = GOLD
  ctx.shadowBlur = 16
  ctx.fillStyle = GOLD
  ctx.fillRect(cx, y, cw, h)
  ctx.restore()
  ctx.restore()

  // Marker.
  const mx = x + pos * w
  ctx.save()
  ctx.shadowColor = '#ffffff'
  ctx.shadowBlur = frozen ? 24 : 12
  const markerColor = !frozen ? '#ffffff' : s.action === 'bitten' ? DANGER : resultColor(s)
  ctx.fillStyle = markerColor
  ctx.fillRect(mx - 1.5, y - 9, 3, h + 18)
  ctx.restore()
  ctx.fillStyle = markerColor
  ctx.beginPath()
  ctx.moveTo(mx, y - 11)
  ctx.lineTo(mx - 6, y - 20)
  ctx.lineTo(mx + 6, y - 20)
  ctx.closePath()
  ctx.fill()

  // Result readout sits above the track during the freeze.
  if (frozen && s.lastResult && s.action === 'strike') {
    const text = { crit: 'CRITICAL STING', hit: 'STING', graze: 'GRAZE', whiff: 'MISSED', guarded: 'BLOCKED' }[s.lastResult]
    caps(ctx, text, L.w / 2, y - 34, 15, resultColor(s), 'center')
  } else if (s.action === 'bitten') {
    caps(ctx, `${s.opp.name.toUpperCase()} BITES`, L.w / 2, y - 34, 15, DANGER, 'center')
  }

  const hint = s.envenomed
    ? 'venom loaded — the next lunge is lethal'
    : s.venom >= 100
      ? 'SPACE strike  ·  E unleash venom'
      : 'SPACE or click to strike'
  label(ctx, hint, L.w / 2, y + h + 28, 12.5, 'rgba(255,255,255,0.38)', 'center')
}

function resultColor(s: GameState) {
  switch (s.lastResult) {
    case 'crit':
      return GOLD
    case 'hit':
      return VENOM
    case 'graze':
      return '#9fe8c0'
    default:
      return DANGER
  }
}

function drawFx(ctx: CanvasRenderingContext2D, s: GameState) {
  for (const p of s.particles) {
    const a = Math.max(0, p.life / p.max)
    ctx.globalAlpha = a
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  for (const f of s.floaters) {
    const a = Math.max(0, Math.min(1, (f.life / f.max) * 1.6))
    ctx.globalAlpha = a
    ctx.font = `800 ${f.size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`
    ctx.textAlign = 'center'
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'
    ctx.strokeText(f.text, f.x, f.y)
    ctx.fillStyle = f.color
    ctx.fillText(f.text, f.x, f.y)
  }
  ctx.globalAlpha = 1
}
