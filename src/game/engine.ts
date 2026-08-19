import { BASE_STING, COMBO_CAP, COMBO_STEP, CRIT_MULT, GRAZE_MULT, OPPONENTS, VENOM_MULT } from './opponents'
import type { GameState, Result, UiSnapshot } from './types'

export const MAX_HP = 100
export const STRIKE_TIME = 0.5
export const BITTEN_TIME = 0.65
/** HP handed back between rounds — enough to keep a run alive, not enough to coast. */
export const ROUND_HEAL = 30

export type Event = 'hit' | 'crit' | 'graze' | 'whiff' | 'guarded' | 'bite' | 'kill' | 'death'

export interface Band {
  center: number
  half: number
}

const TAU = Math.PI * 2
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo)

export function createState(): GameState {
  const opp = OPPONENTS[0]
  return {
    phase: 'title',
    action: 'ready',
    actionT: 0,
    actionMax: 1,
    index: 0,
    opp,
    oppHp: opp.hp,
    oppMaxHp: opp.hp,
    oppFlash: 0,
    oppRecoil: 0,
    hp: MAX_HP,
    maxHp: MAX_HP,
    playerFlash: 0,
    playerRecoil: 0,
    venom: 0,
    envenomed: false,
    combo: 0,
    bestCombo: 0,
    score: 0,
    roundScore: 0,
    hits: 0,
    crits: 0,
    marker: 0,
    dir: 1,
    markerFrozen: 0,
    aggro: 0,
    stingCenter: 0.5,
    guardCenters: [],
    lastResult: null,
    lastDamage: 0,
    time: 0,
    lash: 0,
    shake: 0,
    flash: 0,
    floaters: [],
    particles: [],
  }
}

/** Roll fresh band positions. Guards never overlap the sting band, drift included. */
export function reseed(s: GameState) {
  const o = s.opp
  const stingHalf = o.zone / 2 + o.drift
  s.stingCenter = rand(0.08 + stingHalf, 0.92 - stingHalf)
  s.guardCenters = []
  const guardHalf = o.guardWidth / 2 + o.drift
  for (let i = 0; i < o.guards; i++) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const c = rand(0.05 + guardHalf, 0.95 - guardHalf)
      if (Math.abs(c - s.stingCenter) < stingHalf + guardHalf + 0.045) continue
      if (s.guardCenters.some((g) => Math.abs(g - c) < guardHalf * 2 + 0.03)) continue
      s.guardCenters.push(c)
      break
    }
  }
  s.dir = Math.random() < 0.5 ? 1 : -1
}

/** Live band geometry, with drift folded in. */
export function bands(s: GameState): { sting: Band; crit: Band; guards: Band[] } {
  const o = s.opp
  const wide = s.envenomed ? 1.6 : 1
  const slide = (phase: number) => o.drift * Math.sin(s.time * o.driftSpeed * TAU * 0.25 + phase)
  const stingCenter = clamp(s.stingCenter + slide(0), 0.03, 0.97)
  return {
    sting: { center: stingCenter, half: (o.zone * wide) / 2 },
    crit: { center: stingCenter, half: (o.crit * wide) / 2 },
    guards: s.guardCenters.map((c, i) => ({
      center: clamp(c + slide(1.7 + i * 2.1), 0.02, 0.98),
      half: o.guardWidth / 2,
    })),
  }
}

export function beginFight(s: GameState, index: number) {
  const opp = OPPONENTS[index]
  s.index = index
  s.opp = opp
  s.oppHp = opp.hp
  s.oppMaxHp = opp.hp
  s.phase = 'fight'
  s.action = 'ready'
  s.actionT = 0
  s.aggro = 0
  s.combo = 0
  s.roundScore = 0
  s.marker = Math.random()
  s.lastResult = null
  s.oppFlash = 0
  s.oppRecoil = 0
  reseed(s)
}

export function startRun(s: GameState) {
  s.hp = MAX_HP
  s.score = 0
  s.venom = 0
  s.envenomed = false
  s.bestCombo = 0
  s.hits = 0
  s.crits = 0
  s.floaters.length = 0
  s.particles.length = 0
  beginFight(s, 0)
}

/** Continue past the round-clear card: next rung, or the run is won. */
export function advance(s: GameState) {
  if (s.index + 1 >= OPPONENTS.length) {
    s.phase = 'win'
    return
  }
  s.hp = Math.min(s.maxHp, s.hp + ROUND_HEAL)
  beginFight(s, s.index + 1)
}

export function comboMult(s: GameState) {
  return Math.min(COMBO_CAP, 1 + s.combo * COMBO_STEP)
}

/** Commit to a lunge. Returns what happened, or null if input is being ignored. */
export function strike(s: GameState): Event | null {
  if (s.phase !== 'fight' || s.action !== 'ready') return null
  const o = s.opp
  const b = bands(s)
  const p = s.marker
  const venomed = s.envenomed
  let result: Result
  if (b.guards.some((g) => Math.abs(p - g.center) <= g.half)) result = 'guarded'
  else if (Math.abs(p - b.crit.center) <= b.crit.half) result = 'crit'
  else if (Math.abs(p - b.sting.center) <= b.sting.half) {
    // Outer fifth of the band is a glancing blow: it lands, but it does not build.
    result = Math.abs(p - b.sting.center) > b.sting.half * 0.8 ? 'graze' : 'hit'
  } else result = 'whiff'

  s.markerFrozen = p
  s.action = 'strike'
  s.actionT = STRIKE_TIME
  s.actionMax = STRIKE_TIME
  s.lastResult = result
  s.lash = 0
  s.envenomed = false

  if (result === 'crit' || result === 'hit' || result === 'graze') {
    const base = result === 'crit' ? BASE_STING * CRIT_MULT : result === 'graze' ? BASE_STING * GRAZE_MULT : BASE_STING
    const dmg = Math.round(base * comboMult(s) * (venomed ? VENOM_MULT : 1))
    s.oppHp = Math.max(0, s.oppHp - dmg)
    s.lastDamage = dmg
    s.oppFlash = 1
    s.oppRecoil = 1
    s.hits++
    if (result === 'crit') s.crits++
    if (result === 'graze') {
      s.venom = Math.min(100, s.venom + 8)
      s.aggro = Math.max(0, s.aggro - 0.1)
      s.roundScore += Math.round(40 * comboMult(s))
    } else {
      s.combo++
      s.bestCombo = Math.max(s.bestCombo, s.combo)
      s.venom = Math.min(100, s.venom + (result === 'crit' ? 30 : 18))
      s.aggro = Math.max(0, s.aggro - (result === 'crit' ? 0.35 : 0.22))
      s.roundScore += Math.round((result === 'crit' ? 250 : 100) * comboMult(s) * (venomed ? 2 : 1))
    }
    s.shake = Math.max(s.shake, result === 'crit' ? 14 : 7)
    if (s.oppHp <= 0) return 'kill'
    return result
  }

  // Missed lunges leave you wide open.
  const dmg = result === 'guarded' ? o.guardBite : o.counter
  if (dmg > 0) {
    s.hp = Math.max(0, s.hp - dmg)
    s.playerFlash = 1
    s.lastDamage = dmg
  }
  s.combo = 0
  s.aggro = Math.min(1, s.aggro + (result === 'guarded' ? 0.25 : 0.15))
  s.shake = Math.max(s.shake, result === 'guarded' ? 12 : 5)
  return result
}

/** Spend a full venom gland: the next lunge is slow, wide and lethal. */
export function unleash(s: GameState): boolean {
  if (s.phase !== 'fight' || s.action !== 'ready') return false
  if (s.envenomed || s.venom < 100) return false
  s.venom = 0
  s.envenomed = true
  return true
}

export function tick(s: GameState, dt: number): Event[] {
  const events: Event[] = []
  s.time += dt
  s.shake = Math.max(0, s.shake - dt * 40)
  s.flash = Math.max(0, s.flash - dt * 3)
  s.oppFlash = Math.max(0, s.oppFlash - dt * 4)
  s.playerFlash = Math.max(0, s.playerFlash - dt * 4)
  s.oppRecoil = Math.max(0, s.oppRecoil - dt * 3)
  s.playerRecoil = Math.max(0, s.playerRecoil - dt * 3)
  stepFx(s, dt)

  if (s.phase !== 'fight') {
    s.lash = Math.max(0, s.lash - dt * 3)
    return events
  }

  if (s.action === 'ready') {
    s.lash = Math.max(0, s.lash - dt * 4)
    const o = s.opp
    const speed = o.sweep * (s.envenomed ? 0.55 : 1)
    s.marker += s.dir * speed * dt
    if (s.marker > 1) {
      s.marker = 2 - s.marker
      s.dir = -1
    } else if (s.marker < 0) {
      s.marker = -s.marker
      s.dir = 1
    }
    // Feint: the marker can double back without warning.
    if (o.reverseChance > 0 && Math.random() < o.reverseChance * dt && s.marker > 0.12 && s.marker < 0.88) {
      s.dir = s.dir === 1 ? -1 : 1
    }

    s.aggro += dt / o.aggro
    if (s.aggro >= 1) {
      s.aggro = 0
      s.markerFrozen = s.marker
      s.hp = Math.max(0, s.hp - o.bite)
      s.lastDamage = o.bite
      s.combo = 0
      s.playerFlash = 1
      s.playerRecoil = 1
      s.action = 'bitten'
      s.actionT = BITTEN_TIME
      s.actionMax = BITTEN_TIME
      s.shake = Math.max(s.shake, 16)
      s.flash = 1
      events.push('bite')
      if (s.hp <= 0) events.push('death')
    }
    return events
  }

  // Mid-animation: the track is frozen while the exchange plays out.
  if (s.action === 'strike') s.lash = Math.min(1, 1 - s.actionT / s.actionMax + 0.15)
  s.actionT -= dt
  if (s.actionT > 0) return events

  s.action = 'ready'
  if (s.hp <= 0) {
    s.phase = 'gameover'
    s.score += s.roundScore
    return events
  }
  if (s.oppHp <= 0) {
    s.phase = 'round'
    s.roundScore += s.hp * 5 + s.bestCombo * 50
    s.score += s.roundScore
    return events
  }
  s.marker = clamp(s.markerFrozen, 0.02, 0.98)
  reseed(s)
  return events
}

function stepFx(s: GameState, dt: number) {
  for (let i = s.floaters.length - 1; i >= 0; i--) {
    const f = s.floaters[i]
    f.life -= dt
    f.y += f.vy * dt
    f.vy *= 0.94
    if (f.life <= 0) s.floaters.splice(i, 1)
  }
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i]
    p.life -= dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += p.gravity * dt
    p.vx *= 0.99
    if (p.life <= 0) s.particles.splice(i, 1)
  }
}

export function snapshot(s: GameState): UiSnapshot {
  return {
    phase: s.phase,
    index: s.index,
    oppName: s.opp.name,
    oppLatin: s.opp.latin,
    oppTagline: s.opp.tagline,
    score: s.score,
    roundScore: s.roundScore,
    bestCombo: s.bestCombo,
    hits: s.hits,
    crits: s.crits,
    hp: s.hp,
    maxHp: s.maxHp,
    venomReady: s.venom >= 100 || s.envenomed,
  }
}
