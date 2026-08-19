export type Art = 'cricket' | 'spider' | 'centipede' | 'mouse' | 'lizard' | 'scorpion'

/** One rung of the ladder. Every difficulty knob the duel exposes lives here. */
export interface Opponent {
  id: string
  name: string
  latin: string
  tagline: string
  art: Art
  hp: number
  /** Damage taken when the threat bar fills. */
  bite: number
  /** Damage taken when a strike lands on empty track. */
  counter: number
  /** Damage taken when a strike lands on a guard band. */
  guardBite: number
  /** Seconds for the threat bar to fill from empty. */
  aggro: number
  /** Track-lengths the marker covers per second. */
  sweep: number
  /** Sting band width, as a fraction of the track. */
  zone: number
  /** Crit core width, as a fraction of the track. */
  crit: number
  guards: number
  guardWidth: number
  /** How far the bands slide back and forth, as a fraction of the track. */
  drift: number
  driftSpeed: number
  /** Per-second chance the marker reverses without warning. */
  reverseChance: number
  tint: string
  accent: string
}

export type Phase = 'title' | 'fight' | 'round' | 'gameover' | 'win'
export type Action = 'ready' | 'strike' | 'bitten'
export type Result = 'crit' | 'hit' | 'graze' | 'whiff' | 'guarded'

export interface Floater {
  x: number
  y: number
  vy: number
  life: number
  max: number
  text: string
  color: string
  size: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  color: string
  size: number
  gravity: number
}

export interface GameState {
  phase: Phase
  action: Action
  /** Seconds left in the current strike / bitten animation. */
  actionT: number
  actionMax: number
  index: number
  opp: Opponent
  oppHp: number
  oppMaxHp: number
  oppFlash: number
  oppRecoil: number
  hp: number
  maxHp: number
  playerFlash: number
  playerRecoil: number
  venom: number
  envenomed: boolean
  combo: number
  bestCombo: number
  score: number
  roundScore: number
  hits: number
  crits: number
  /** Marker position along the track, 0..1. */
  marker: number
  dir: 1 | -1
  markerFrozen: number
  aggro: number
  stingCenter: number
  guardCenters: number[]
  lastResult: Result | null
  lastDamage: number
  time: number
  lash: number
  shake: number
  flash: number
  floaters: Floater[]
  particles: Particle[]
}

/** What the React overlay needs; snapshotted only when the phase changes. */
export interface UiSnapshot {
  phase: Phase
  index: number
  oppName: string
  oppLatin: string
  oppTagline: string
  score: number
  roundScore: number
  bestCombo: number
  hits: number
  crits: number
  hp: number
  maxHp: number
  venomReady: boolean
}
