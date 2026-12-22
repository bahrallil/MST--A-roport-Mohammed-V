import { createRoot } from 'react-dom/client'
import { App } from './App'
import { useApp, VIEWS, type View } from './app/store'
import { boot } from './engine/engine'
import type { Algorithm, AlgorithmId, Graph } from './engine/types'
import './styles.css'

const fromHash = (): View => {
  const name = location.hash.slice(1)
  return (VIEWS as readonly string[]).includes(name) ? (name as View) : 'airport'
}
useApp.setState({ view: fromHash() })
addEventListener('hashchange', () => useApp.setState({ view: fromHash() }))

const root = createRoot(document.getElementById('root')!)

boot().then(
  ({ graphs, algorithms, server, facts }) => {
    // on claude.ai, a new version of the page keeps the graph somebody is drawing
    const hot = (window as { claude?: { hot?: { data?: { lab?: Graph }; snapshot?: (f: () => unknown) => void } } }).claude?.hot
    const saved = hot?.data?.lab
    hot?.snapshot?.(() => ({ lab: useApp.getState().lab }))
    useApp.setState({
      ready: true, graphs, server, facts,
      algorithms: Object.fromEntries(algorithms.map((a) => [a.id, a])) as Record<AlgorithmId, Algorithm>,
      lab: saved?.vertices ? saved : { vertices: graphs.airport.vertices, edges: graphs.airport.edges },
    })
    root.render(<App />)
  },
  (e: Error) => root.render(
    <div className="grid h-full place-items-center p-6 text-center">
      <div className="max-w-md">
        <h1 className="text-[22px]">MST Explorer n’a pas pu charger ses données</h1>
        <p className="mt-2 text-soft">{e.message}. Si vous avez ouvert le fichier directement, lancez plutôt le projet avec <code className="font-mono">python run.py</code>.</p>
      </div>
    </div>,
  ),
)
