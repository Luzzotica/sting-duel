import { useEffect, useRef } from 'react'

/**
 * Animated grid behind the placeholder panel. It exists to prove the whole
 * pipeline works end to end — canvas, DPR scaling, resize, requestAnimationFrame
 * — so a new game can start from a known-good render loop. Delete it when the
 * real game lands.
 */
export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let frame = 0
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      canvas.style.width = window.innerWidth + 'px'
      canvas.style.height = window.innerHeight + 'px'
    }
    resize()
    window.addEventListener('resize', resize)

    const start = performance.now()
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      const t = (now - start) / 1000
      const w = window.innerWidth
      const h = window.innerHeight

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = '#02040a'
      ctx.fillRect(0, 0, w, h)

      const size = 64
      const drift = (t * 14) % size
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(110, 231, 255, ' + (0.06 + 0.03 * Math.sin(t)).toFixed(3) + ')'
      ctx.beginPath()
      for (let x = -size + drift; x < w + size; x += size) {
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
      }
      for (let y = -size + drift; y < h + size; y += size) {
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
      }
      ctx.stroke()

      // A slow pulse of light sweeping across the grid.
      const cx = w / 2 + Math.cos(t * 0.35) * w * 0.3
      const cy = h / 2 + Math.sin(t * 0.27) * h * 0.28
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.42)
      glow.addColorStop(0, 'rgba(110, 231, 255, 0.10)')
      glow.addColorStop(1, 'rgba(110, 231, 255, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={ref} className="backdrop" />
}
