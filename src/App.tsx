import { Backdrop } from './Backdrop'

const PROJECT = 'P4'
const PORT = 3073
const PUBLIC_URL = 'p4game.luzz.k2.dev'

const WIRED = [
  ['React 19 + TypeScript', 'strict mode, no emit — tsc runs as part of the build'],
  ['Vite dev server', 'port ' + PORT + ', strictPort — the public subdomain points here'],
  ['Public subdomain', PUBLIC_URL + ' via the K2 Connect tunnel'],
  ['Render loop', 'canvas + requestAnimationFrame proven by the grid behind this panel'],
]

export default function App() {
  return (
    <>
      <Backdrop />
      <main className="shell">
        <div className="panel">
          <div className="eyebrow">scaffold ready · no game yet</div>
          <h1>{PROJECT}</h1>
          <p className="lede">
            An empty React game workspace, wired up and serving. Build the game in{' '}
            <code>src/</code> and replace this screen.
          </p>

          <ul className="checklist">
            {WIRED.map(([title, detail]) => (
              <li key={title}>
                <span className="tick">✓</span>
                <span>
                  <b>{title}</b>
                  <span className="detail">{detail}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="next">
            <div className="stat-label">start here</div>
            <code>src/App.tsx</code>
          </div>
        </div>
      </main>
    </>
  )
}
