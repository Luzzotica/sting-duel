import type { Art } from '../types'

/** Procedural critters. Every one is drawn facing right in a local space where
 *  the ground is y = 0 and the body is roughly 140 units long; the caller
 *  mirrors the opponents so the two face off. */

export interface CreatureOpts {
  t: number
  /** 0..1 white-out on damage. */
  flash: number
  /** 0..1 tail-lash progress (scorpion only). */
  lash: number
  venom: boolean
}

function hex(c: string) {
  const n = parseInt(c.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Blend towards white for the damage flash. */
export function mix(a: string, b: string, t: number) {
  const [r1, g1, b1] = hex(a)
  const [r2, g2, b2] = hex(b)
  const r = Math.round(r1 + (r2 - r1) * t)
  const g = Math.round(g1 + (g2 - g1) * t)
  const bl = Math.round(b1 + (b2 - b1) * t)
  return `rgb(${r},${g},${bl})`
}

function limb(ctx: CanvasRenderingContext2D, pts: number[][], width: number, color: string) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.stroke()
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function bez(p0: number[], p1: number[], p2: number[], p3: number[], t: number) {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ]
}

const lerpPt = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

function eye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 12
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
}

/* ---------------------------------------------------------------- scorpion */

export interface ScorpionPalette {
  shell: string
  dark: string
  light: string
  glow: string
}

export const PLAYER_PALETTE: ScorpionPalette = {
  shell: '#2f2a4d',
  dark: '#1a1730',
  light: '#5b5390',
  glow: '#8bff5a',
}

export const RIVAL_PALETTE: ScorpionPalette = {
  shell: '#3f2b52',
  dark: '#231437',
  light: '#7a5397',
  glow: '#c07bff',
}

export function drawScorpion(ctx: CanvasRenderingContext2D, o: CreatureOpts, pal: ScorpionPalette) {
  const f = o.flash
  const shell = mix(pal.shell, '#ffffff', f)
  const dark = mix(pal.dark, '#ffffff', f * 0.8)
  const light = mix(pal.light, '#ffffff', f)
  const breathe = Math.sin(o.t * 2.1) * 1.6
  const lash = o.lash

  // Eight walking legs, back pairs first so the near ones overlap them.
  for (const side of [-1, 1]) {
    const back = side < 0
    const col = back ? dark : mix(pal.shell, '#ffffff', f * 0.9)
    for (let i = 0; i < 4; i++) {
      const hipX = 12 - i * 15
      const hipY = -28 + side * 2
      const reach = [34, 20, 2, -18][i]
      const step = Math.sin(o.t * 2.6 + i * 1.4 + (back ? 1.7 : 0)) * 2.4
      const footX = hipX + reach + step
      const kneeX = (hipX + footX) / 2 + 4
      const kneeY = -46 - (back ? 3 : 0) + step * 0.5
      limb(ctx, [[hipX, hipY], [kneeX, kneeY], [footX, -2]], back ? 3.2 : 4, col)
    }
  }

  // Metasoma: a cubic that unfurls from a coiled guard into a forward lash.
  const ease = lash < 0.5 ? 2 * lash * lash : 1 - Math.pow(-2 * lash + 2, 2) / 2
  const idle = [
    [-30, -34 + breathe],
    [-64, -96],
    [8, -124],
    [42, -86],
  ]
  const out = [
    [-30, -34],
    [-18, -116],
    [86, -108],
    [122, -44],
  ]
  const p = idle.map((pt, i) => lerpPt(pt, out[i], ease))
  const segs = 8
  let tip = p[3]
  let prev = p[0]
  for (let i = 1; i <= segs; i++) {
    const pt = bez(p[0], p[1], p[2], p[3], i / segs)
    const r = 10 - (i / segs) * 5.5
    blob(ctx, pt[0], pt[1], r, r * 0.94, 0, i % 2 ? shell : light)
    prev = pt
    tip = pt
  }
  // Telson and the barb itself.
  const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]) + (1 - ease) * 0.9
  ctx.save()
  ctx.translate(tip[0], tip[1])
  ctx.rotate(ang)
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.ellipse(2, 0, 9, 7.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = mix('#f3f0ff', '#ffffff', f)
  ctx.beginPath()
  ctx.moveTo(8, -4)
  ctx.quadraticCurveTo(24, -3, 30, 3)
  ctx.quadraticCurveTo(20, 3, 8, 5)
  ctx.closePath()
  ctx.fill()
  if (o.venom) {
    const bead = 2 + Math.sin(o.t * 8) * 0.8
    ctx.fillStyle = pal.glow
    ctx.shadowColor = pal.glow
    ctx.shadowBlur = 18
    ctx.beginPath()
    ctx.arc(31, 3, bead + 1.6, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
  }
  ctx.restore()

  // Mesosoma and carapace.
  for (let i = 0; i < 5; i++) {
    const x = -30 + i * 12
    blob(ctx, x, -28 + breathe * 0.4, 12 - i * 0.4, 15 - i * 0.5, 0, i % 2 ? shell : mix(pal.shell, '#ffffff', f * 0.9 + 0.06))
  }
  blob(ctx, 28, -29 + breathe * 0.3, 24, 17, 0, shell)
  blob(ctx, 30, -33 + breathe * 0.3, 17, 8, 0, light)
  eye(ctx, 36, -34, 2.4, pal.glow)
  eye(ctx, 42, -31, 1.8, pal.glow)

  // Pedipalps: upper and lower arm, then a pincer that flexes with the breath.
  const grip = 0.5 + Math.sin(o.t * 1.7) * 0.5
  for (const [ey, sign] of [[-46, -1], [-16, 1]] as const) {
    const elbowX = 66
    const tipX = 100 + sign * 2
    const tipY = ey + sign * -4
    limb(ctx, [[46, -30 + sign * 4], [elbowX, ey], [tipX, tipY]], 8, sign < 0 ? shell : light)
    ctx.save()
    ctx.translate(tipX, tipY)
    ctx.rotate(sign * -0.12)
    ctx.fillStyle = sign < 0 ? light : shell
    ctx.beginPath()
    ctx.ellipse(6, 0, 17, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    // Two fingers, opening a little on the breath.
    const open = 4 + grip * 5
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(16, -3)
    ctx.quadraticCurveTo(30, -open, 38, -open * 0.6)
    ctx.moveTo(16, 3)
    ctx.quadraticCurveTo(30, open, 38, open * 0.6)
    ctx.stroke()
    ctx.restore()
  }
}

/* --------------------------------------------------------------- opponents */

function drawCricket(ctx: CanvasRenderingContext2D, o: CreatureOpts, tint: string, accent: string) {
  const body = mix(tint, '#ffffff', o.flash)
  const dark = mix('#4a5a3a', '#ffffff', o.flash * 0.8)
  const hop = Math.abs(Math.sin(o.t * 2.2)) * 3
  ctx.save()
  ctx.translate(0, -hop)
  for (let i = 0; i < 2; i++) {
    limb(ctx, [[10 - i * 14, -26], [22 - i * 16, -44], [34 - i * 18, -2]], 3, dark)
  }
  // Saltatorial hind leg — the big folded jumper.
  limb(ctx, [[-14, -30], [-46, -62], [-56, -2]], 6, dark)
  blob(ctx, -10, -28, 36, 19, -0.12, body)
  blob(ctx, -14, -34, 32, 10, -0.16, mix('#6d7f4e', '#ffffff', o.flash))
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'
  ctx.lineWidth = 1.4
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(-34 + i * 12, -40)
    ctx.lineTo(-30 + i * 12, -20)
    ctx.stroke()
  }
  blob(ctx, 26, -32, 17, 15, 0, body)
  eye(ctx, 33, -37, 3, accent)
  limb(ctx, [[36, -40], [58, -58], [76, -54]], 2, dark)
  limb(ctx, [[36, -34], [60, -44], [80, -36]], 2, dark)
  ctx.restore()
}

function drawSpider(ctx: CanvasRenderingContext2D, o: CreatureOpts, tint: string, accent: string) {
  const body = mix(tint, '#ffffff', o.flash)
  const dark = mix('#8a5f38', '#ffffff', o.flash * 0.8)
  const scuttle = Math.sin(o.t * 4) * 2
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hipX = 6 - i * 13
      const sway = Math.sin(o.t * 5 + i * 1.1 + (side < 0 ? 1.6 : 0)) * 4
      const outX = hipX + [40, 22, -8, -34][i] + sway
      limb(
        ctx,
        [[hipX, -34], [hipX + (outX - hipX) * 0.5, -70 - i * 3 + side * 4], [outX, -2]],
        side < 0 ? 2.6 : 3.4,
        side < 0 ? dark : body,
      )
    }
  }
  ctx.save()
  ctx.translate(scuttle * 0.4, 0)
  blob(ctx, -30, -36, 34, 24, 0.06, body)
  blob(ctx, -34, -44, 26, 12, 0.06, mix('#f0cf9c', '#ffffff', o.flash))
  blob(ctx, 6, -34, 22, 19, 0, body)
  // Chelicerae: the oversized jaws, chewing on the idle.
  const gape = 6 + Math.sin(o.t * 3.4) * 5
  for (const sign of [-1, 1]) {
    ctx.fillStyle = mix('#f4e0bc', '#ffffff', o.flash)
    ctx.beginPath()
    ctx.moveTo(20, -34 + sign * 4)
    ctx.quadraticCurveTo(46, -34 + sign * (10 + gape), 60, -34 + sign * (2 + gape * 0.5))
    ctx.quadraticCurveTo(44, -34 + sign * (2 + gape), 20, -34 + sign * 10)
    ctx.closePath()
    ctx.fill()
  }
  eye(ctx, 18, -44, 2.6, accent)
  eye(ctx, 23, -42, 2, accent)
  limb(ctx, [[14, -44], [40, -66], [62, -70]], 2.6, dark)
  ctx.restore()
}

function drawCentipede(ctx: CanvasRenderingContext2D, o: CreatureOpts, tint: string, accent: string) {
  const body = mix(tint, '#ffffff', o.flash)
  const dark = mix('#8c3325', '#ffffff', o.flash * 0.8)
  const N = 15
  const pts: number[][] = []
  for (let i = 0; i < N; i++) {
    const x = 44 - i * 11
    const y = -40 + Math.sin(o.t * 4 - i * 0.62) * 9
    pts.push([x, y])
  }
  for (let i = N - 1; i >= 0; i--) {
    const [x, y] = pts[i]
    const wave = Math.sin(o.t * 8 - i * 0.62)
    limb(ctx, [[x, y], [x - 4, y + 16 + wave * 3], [x - 10 + wave * 5, -2]], 2.2, dark)
    limb(ctx, [[x, y], [x + 6, y + 14 - wave * 3], [x + 12 - wave * 5, -2]], 2.2, mix(tint, '#000000', 0.25))
  }
  for (let i = N - 1; i >= 0; i--) {
    const [x, y] = pts[i]
    const r = 10 - (i / N) * 3.5
    blob(ctx, x, y, r * 0.9, r, 0, i % 2 ? body : mix(tint, '#ffffff', 0.14 + o.flash))
  }
  const head = pts[0]
  blob(ctx, head[0] + 8, head[1], 12, 10, 0, body)
  eye(ctx, head[0] + 12, head[1] - 4, 2.4, accent)
  // Forcipules and antennae.
  for (const sign of [-1, 1]) {
    limb(ctx, [[head[0] + 16, head[1] + sign * 4], [head[0] + 30, head[1] + sign * 12]], 3, mix('#ffd9a0', '#ffffff', o.flash))
    limb(
      ctx,
      [[head[0] + 14, head[1] - 4], [head[0] + 34, head[1] - 18 + sign * 8], [head[0] + 52, head[1] - 22 + sign * 16]],
      2,
      dark,
    )
  }
}

function drawMouse(ctx: CanvasRenderingContext2D, o: CreatureOpts, tint: string, accent: string) {
  const body = mix(tint, '#ffffff', o.flash)
  const belly = mix('#f6ecdf', '#ffffff', o.flash)
  const dark = mix('#8d7663', '#ffffff', o.flash * 0.8)
  const bob = Math.sin(o.t * 3.1) * 2.5
  // Tail, whipping behind.
  ctx.strokeStyle = dark
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-44, -30)
  ctx.quadraticCurveTo(-84, -30 + Math.sin(o.t * 3) * 16, -96, -62 + Math.sin(o.t * 3) * 10)
  ctx.stroke()
  for (let i = 0; i < 2; i++) {
    limb(ctx, [[-18 + i * 40, -26], [-24 + i * 42, -12], [-14 + i * 44, -2]], 5, dark)
  }
  ctx.save()
  ctx.translate(0, bob)
  blob(ctx, -8, -34, 40, 28, -0.06, body)
  blob(ctx, -6, -22, 32, 15, -0.04, belly)
  // Ears.
  for (const [ex, ey, r] of [[20, -60, 13], [38, -56, 11]] as const) {
    blob(ctx, ex, ey, r, r, 0, body)
    blob(ctx, ex + 1, ey + 1, r * 0.6, r * 0.6, 0, mix('#e0a89a', '#ffffff', o.flash))
  }
  blob(ctx, 30, -38, 22, 20, 0, body)
  // Snout.
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.moveTo(40, -48)
  ctx.quadraticCurveTo(62, -38, 58, -28)
  ctx.quadraticCurveTo(46, -26, 38, -30)
  ctx.closePath()
  ctx.fill()
  blob(ctx, 59, -31, 4, 3.4, 0, '#2a1620')
  eye(ctx, 34, -44, 3.4, accent)
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = 1
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath()
    ctx.moveTo(56, -32)
    ctx.quadraticCurveTo(74, -32 + i * 9, 86, -28 + i * 15)
    ctx.stroke()
  }
  ctx.restore()
}

function drawLizard(ctx: CanvasRenderingContext2D, o: CreatureOpts, tint: string, accent: string) {
  const body = mix(tint, '#ffffff', o.flash)
  const dark = mix('#54683f', '#ffffff', o.flash * 0.8)
  const sway = Math.sin(o.t * 3.6)
  // Whip tail: long, tapered, always moving.
  ctx.lineCap = 'round'
  for (let i = 0; i < 10; i++) {
    const t = i / 9
    const x = -34 - t * 96
    const y = -28 + Math.sin(o.t * 3.6 - t * 3.2) * (10 + t * 26)
    blob(ctx, x, y, 9 - t * 8, 8 - t * 7, 0, i % 2 ? body : dark)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const hipX = 18 - i * 46
      const st = Math.sin(o.t * 5 + i * 2 + (side < 0 ? 2.4 : 0)) * 7
      limb(
        ctx,
        [[hipX, -26], [hipX + 16 + st * 0.4, -40 - side * 3], [hipX + 6 + st, -2]],
        side < 0 ? 3.4 : 4.6,
        side < 0 ? dark : body,
      )
    }
  }
  blob(ctx, -6, -28, 42, 15, sway * 0.02, body)
  blob(ctx, -6, -34, 36, 6, sway * 0.02, mix(tint, '#ffffff', 0.2 + o.flash))
  ctx.fillStyle = dark
  for (let i = 0; i < 7; i++) {
    ctx.beginPath()
    ctx.moveTo(-32 + i * 11, -40)
    ctx.lineTo(-27 + i * 11, -46)
    ctx.lineTo(-22 + i * 11, -40)
    ctx.closePath()
    ctx.fill()
  }
  // Wedge head.
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.moveTo(28, -38)
  ctx.quadraticCurveTo(72, -34, 76, -24)
  ctx.quadraticCurveTo(60, -16, 28, -20)
  ctx.closePath()
  ctx.fill()
  eye(ctx, 50, -31, 3.6, accent)
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(60, -24)
  ctx.lineTo(76, -24)
  ctx.stroke()
  // Flicking tongue.
  if (Math.sin(o.t * 1.7) > 0.7) {
    limb(ctx, [[76, -24], [92, -22], [100, -28]], 1.8, '#ff6f8f')
  }
}

export function drawOpponent(ctx: CanvasRenderingContext2D, art: Art, o: CreatureOpts, tint: string, accent: string) {
  switch (art) {
    case 'cricket':
      return drawCricket(ctx, o, tint, accent)
    case 'spider':
      return drawSpider(ctx, o, tint, accent)
    case 'centipede':
      return drawCentipede(ctx, o, tint, accent)
    case 'mouse':
      return drawMouse(ctx, o, tint, accent)
    case 'lizard':
      return drawLizard(ctx, o, tint, accent)
    case 'scorpion':
      return drawScorpion(ctx, o, RIVAL_PALETTE)
  }
}
