/** Runs the project's own Python files with Pyodide, off the main thread. */
import { zip } from './library'

interface Pyodide {
  FS: { mkdirTree(path: string): void; writeFile(path: string, data: string): void }
  runPython(code: string): unknown
  globals: { get(name: string): (...args: unknown[]) => string }
}

const VERSION = '314.0.8'
const CDN = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`

let python: Promise<Pyodide> | null = null

/** Address of the standard library, if it is hosted as text next to this page. */
async function library(base: string): Promise<string> {
  const res = await fetch(`${base}pyodide/library.json`)
  if (!res.ok) throw new Error('Aucune copie de Pyodide à côté de cette page')
  return URL.createObjectURL(zip((await res.json()) as [string, string][]))
}

async function boot(base: string): Promise<Pyodide> {
  const files = (await (await fetch(`${base}data/python.json`)).json()) as Record<string, string>
  let failure: unknown
  for (const home of [`${base}pyodide/`, CDN]) {
    try {
      const stdLibURL = home === CDN ? undefined : await library(base)
      const { loadPyodide } = await import(/* @vite-ignore */ `${home}pyodide.mjs`)
      const py: Pyodide = await loadPyodide({ indexURL: home, ...(stdLibURL && { stdLibURL }), env: { HOME: '/home/pyodide', PYTHONHASHSEED: '0' } })
      for (const [path, text] of Object.entries(files)) {
        const full = `/project/${path}`
        py.FS.mkdirTree(full.slice(0, full.lastIndexOf('/')))
        py.FS.writeFile(full, text)
      }
      py.runPython('import sys\nsys.path.insert(0, "/project")\nfrom backend.engine.api import run_json')
      return py
    } catch (error) {
      failure = error
    }
  }
  throw failure
}

self.onmessage = async (e: MessageEvent) => {
  const { boot: base, id, algorithm, graph, start } = e.data
  if (base !== undefined) {
    python = boot(base)
    python.then(() => self.postMessage({ ready: true }), () => self.postMessage({ fatal: 'Python n’a pas pu être chargé. Vérifiez la connexion Internet, ou lancez le projet avec python run.py.' }))
    return
  }
  try {
    const py = await python!
    const answer = JSON.parse(py.globals.get('run_json')(algorithm, graph, start))
    self.postMessage(answer.error ? { id, error: answer.error } : { id, trace: answer.ok })
  } catch (error) {
    self.postMessage({ id, error: String(error) })
  }
}
