import { useEffect, useRef, useState } from 'react'
import { advance, createState, snapshot, startRun, strike, tick, unleash } from './game/engine'
import { OPPONENTS } from './game/opponents'
import { computeLayout, draw, spawnBiteFx, spawnStrikeFx, type Layout } from './game/render'
import type { UiSnapshot } from './game/types'

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef(createState())
  const layoutRef = useRef<Layout>(computeLayout(1280, 780))
  const [ui, setUi] = useState<UiSnapshot>(() => snapshot(stateRef.current))

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const s = stateRef.current
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      layoutRef.current = computeLayout(w, h)
    }
    resize()
    window.addEventListener('resize', resize)

    /** SPACE does the obvious thing in every phase. */
    const commit = () => {
      const L = layoutRef.current
      switch (s.phase) {
        case 'title':
        case 'gameover':
        case 'win':
          startRun(s)
          break
        case 'round':
          advance(s)
          break
        case 'fight': {
          const ev = strike(s)
          if (ev && s.lastResult) spawnStrikeFx(s, L, s.lastResult)
          break
        }
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault()
        commit()
      } else if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault()
        unleash(s)
      } else if (e.code === 'KeyR' && s.phase !== 'title') {
        e.preventDefault()
        startRun(s)
      }
    }
    const onClick = () => commit()
    window.addEventListener('keydown', onKey)
    canvas.addEventListener('mousedown', onClick)

    let raf = 0
    let last = performance.now()
    let seenPhase = s.phase
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const L = layoutRef.current
      for (const ev of tick(s, dt)) {
        if (ev === 'bite') spawnBiteFx(s, L)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(ctx, s, L)
      if (s.phase !== seenPhase) {
        seenPhase = s.phase
        setUi(snapshot(s))
      }
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', onKey)
      canvas.removeEventListener('mousedown', onClick)
    }
  }, [])

  return (
    <>
      <canvas ref={canvasRef} className="stage" />
      <Overlay ui={ui} />
    </>
  )
}

function Overlay({ ui }: { ui: UiSnapshot }) {
  if (ui.phase === 'fight') return null
  const next = OPPONENTS[ui.index + 1]

  if (ui.phase === 'title') {
    return (
      <div className="overlay">
        <div className="card title-card">
          <div className="eyebrow">a duel in the dark</div>
          <h1>STING</h1>
          <p className="lede">
            You are a scorpion. Six things in this desert want you dead. You get one tail and a
            fraction of a second to use it.
          </p>
          <ul className="rules">
            <li>
              <b className="k">SPACE</b> lunges. Land the marker in the <b className="ok">green band</b> to sting,
              the <b className="crit">gold core</b> for a critical.
            </li>
            <li>
              <b className="k">Red bands</b> are guarded — striking one hurts more than missing.
            </li>
            <li>
              The <b className="bad">threat bar</b> never stops filling. Wait too long and it bites you.
            </li>
            <li>
              <b className="k">E</b> unleashes a full venom gland: the marker slows, the band widens, and the
              next sting hits three times as hard.
            </li>
          </ul>
          <div className="prompt">press SPACE to begin</div>
        </div>
      </div>
    )
  }

  if (ui.phase === 'round') {
    return (
      <div className="overlay">
        <div className="card">
          <div className="eyebrow ok">round {ui.index + 1} cleared</div>
          <h2>{ui.oppName} is dead</h2>
          <div className="tally">
            <div>
              <span>round score</span>
              <b>{ui.roundScore.toLocaleString()}</b>
            </div>
            <div>
              <span>total</span>
              <b>{ui.score.toLocaleString()}</b>
            </div>
            <div>
              <span>best chain</span>
              <b>{ui.bestCombo}</b>
            </div>
          </div>
          {next && (
            <div className="next-up">
              <div className="eyebrow">next</div>
              <h3>
                {next.name} <i>{next.latin}</i>
              </h3>
              <p>{next.tagline}</p>
              <div className="heal">+30 HP recovered before the next duel</div>
            </div>
          )}
          <div className="prompt">press SPACE to continue</div>
        </div>
      </div>
    )
  }

  const won = ui.phase === 'win'
  return (
    <div className="overlay">
      <div className="card">
        <div className={'eyebrow ' + (won ? 'ok' : 'bad')}>{won ? 'the desert is yours' : 'you died'}</div>
        <h2>{won ? 'Every challenger stung' : `Killed by the ${ui.oppName}`}</h2>
        <div className="tally">
          <div>
            <span>final score</span>
            <b>{ui.score.toLocaleString()}</b>
          </div>
          <div>
            <span>stings landed</span>
            <b>{ui.hits}</b>
          </div>
          <div>
            <span>criticals</span>
            <b>{ui.crits}</b>
          </div>
          <div>
            <span>best chain</span>
            <b>{ui.bestCombo}</b>
          </div>
        </div>
        <div className="prompt">press SPACE to fight again</div>
      </div>
    </div>
  )
}
