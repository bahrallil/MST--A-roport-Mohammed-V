import cytoscape, { type Core, type NodeSingular } from 'cytoscape'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../app/store'
import { count } from '../ui/text'
import type { Graph } from '../engine/types'
import { EDGE_WORDS, groupColour, type EdgeLook, type VertexState } from './look'
import { VertexPlate, WeightPlate } from './Plates'
import { nameBox, nameCost, nameSides, nameSize, SHIFT, type Side } from './sides'

interface Props {
  graph: Graph
  edges?: Record<string, EdgeLook>
  vertices?: Record<string, VertexState>
  groups?: Record<string, string> | null
  names?: boolean
  movable?: boolean
  /** Wheel, pinch and drag move the view. Left out on pages that scroll, where they have to scroll the page. */
  free?: boolean
  picked?: string | null
  /** Continue from the positions left behind by the previous view. */
  arriving?: boolean
  /** The view is re-centred whenever this value changes. */
  fitKey?: string | number
  pad?: [top: number, side: number, bottom: number]
  onMove?: (id: string, x: number, y: number) => void
  onVertex?: (id: string) => void
  onEdge?: (id: string) => void
  onEmpty?: (x: number, y: number) => void
  className?: string
}

const LINE: Record<string, object> = {
  idle: { width: 2, 'line-color': '#48658a', 'line-opacity': 0.85, 'line-style': 'solid', 'underlay-opacity': 0, 'z-index': 1 },
  frontier: { width: 2.5, 'line-color': '#f6bd41', 'line-opacity': 0.7, 'line-style': 'solid', 'underlay-opacity': 0, 'z-index': 3 },
  look: { width: 5, 'line-color': '#f6bd41', 'line-opacity': 1, 'line-style': 'dashed', 'line-dash-pattern': [12, 6], 'underlay-opacity': 0.16, 'underlay-color': '#f6bd41', 'z-index': 8 },
  best: { width: 5, 'line-color': '#f6bd41', 'line-opacity': 1, 'line-style': 'solid', 'underlay-opacity': 0.1, 'underlay-color': '#f6bd41', 'z-index': 7 },
  mark: { width: 5, 'line-color': '#f6bd41', 'line-opacity': 1, 'line-style': 'solid', 'underlay-opacity': 0.1, 'underlay-color': '#f6bd41', 'z-index': 7 },
  tree: { width: 6, 'line-color': '#4fd08c', 'line-opacity': 1, 'line-style': 'solid', 'underlay-opacity': 0.16, 'underlay-color': '#4fd08c', 'z-index': 6 },
  rejected: { width: 2.5, 'line-color': '#ef6470', 'line-opacity': 0.9, 'line-style': 'dashed', 'line-dash-pattern': [3, 6], 'underlay-opacity': 0, 'z-index': 2 },
}

/** Phones, also held sideways: smaller plates, and letters instead of names. */
const tight = (el: HTMLElement) => el.clientWidth < 440 || el.clientHeight < 300

/**
 * The interactive graph. Cytoscape.js handles positions, dragging, panning, zooming and the lines;
 * vertices and costs are HTML plates kept in step with it, so text stays sharp at every size.
 */
export function GraphView({ graph, edges, vertices, groups, names: wanted = true, movable, free, picked, arriving, fitKey, pad = [14, 14, 14], onMove, onVertex, onEdge, onEmpty, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const cy = useRef<Core | null>(null)
  const [narrow, setNarrow] = useState(false)
  const [moved, setMoved] = useState(false)
  const names = wanted && !narrow // on a phone the letters have to do
  const portrait = useRef(false)
  const sides = useRef<Record<string, Side>>({})
  const handlers = useRef({ onMove, onVertex, onEdge, onEmpty })
  handlers.current = { onMove, onVertex, onEdge, onEmpty }
  const live = useRef(graph)
  live.current = graph

  // Graph coordinates are scaled so that Cytoscape works in screen pixels: line widths then stay constant.
  const scale = useRef(1)
  const place = (v: { x: number; y: number }) => { const k = scale.current; return portrait.current ? { x: v.y * k, y: v.x * k } : { x: v.x * k, y: -v.y * k } }
  const unplace = (p: { x: number; y: number }) => { const k = scale.current; return portrait.current ? { x: p.y / k, y: p.x / k } : { x: p.x / k, y: -p.y / k } }

  const fit = useRef(() => {})
  fit.current = () => {
    const c = cy.current, el = box.current
    if (!c || !el || !live.current.vertices.length) return
    const { clientWidth: w, clientHeight: h } = el
    if (!w || !h) return
    const { vertices } = live.current
    const small = tight(el), bottom = small ? Math.min(pad[2], 14) : pad[2] // the legend is hidden on phones
    // room needed around a vertex for its plate and its name, in pixels
    const measure = (upright: boolean) => {
      portrait.current = upright
      scale.current = 1
      const points = vertices.map(place)
      const W = Math.max(60, w - 2 * pad[1]), H = Math.max(60, h - pad[0] - bottom), half = small ? 18 : 22
      const at = (z: number) => points.map((p) => ({ x: p.x * z, y: p.y * z }))
      /** The largest scale at which the graph fits into the window together with its names. */
      const layout = (side: Record<string, Side>, z: number) => {
        const room = vertices.map((v) => {
          const [x0, y0, x1, y1] = side[v.id] && v.label !== v.id ? nameBox(side[v.id], nameSize(v.label)) : [0, 0, 0, 0]
          return { l: Math.max(half, 4 - x0), r: Math.max(half, 4 + x1), t: Math.max(half + 2, 4 - y0), b: Math.max(half + 2, 4 + y1) }
        })
        let box = [0, 0, 0, 0]
        for (let i = 0; i < 12; i++) {
          box = [
            Math.min(...points.map((p, j) => p.x * z - room[j].l)), Math.max(...points.map((p, j) => p.x * z + room[j].r)),
            Math.min(...points.map((p, j) => p.y * z - room[j].t)), Math.max(...points.map((p, j) => p.y * z + room[j].b)),
          ]
          z *= Math.min(W / (box[1] - box[0]), H / (box[3] - box[2]))
          z = Math.min(Math.max(z, 0.02), 0.6)
        }
        return { side, box, z }
      }
      const bare = layout({}, 1)
      if (!wanted || small) return bare
      // the best place for a name depends on the scale, and the scale on the room that the names need: try a few, keep the clearest
      let best = bare, score = Infinity, last = bare
      for (let i = 0; i < 8; i++) {
        last = layout(nameSides(live.current, at(last.z), i % 2 ? undefined : [W, H]), last.z)
        const s = nameCost(live.current, at(last.z), last.side) + 4 * (1 - last.z / bare.z)
        if (s < score - 0.01) { score = s; best = last }
      }
      return best
    }
    // turn the drawing a quarter when that makes clearly better use of a tall window
    const upright = measure(true), flat = measure(false)
    const best = !movable && upright.z > flat.z * 1.25 ? upright : flat
    portrait.current = best === upright
    scale.current = best.z
    sides.current = best.side
    const [x0, x1, y0, y1] = best.box
    const size = small ? 36 : 44
    c.batch(() => { c.nodes().style({ width: size, height: size }); vertices.forEach((v) => c.getElementById(v.id).position(place(v))) })
    c.viewport({ zoom: 1, pan: { x: w / 2 - (x0 + x1) / 2, y: pad[0] + (h - pad[0] - bottom) / 2 - (y0 + y1) / 2 } })
  }

  // one Cytoscape instance for the life of the component
  useLayoutEffect(() => {
    const c = cytoscape({
      container: canvas.current!, minZoom: 0.4, maxZoom: 3, boxSelectionEnabled: false, autoungrabify: !movable, autounselectify: true,
      style: [
        { selector: 'node', style: { width: 44, height: 44, shape: 'round-rectangle', 'background-opacity': 0, 'overlay-opacity': 0 } },
        { selector: 'edge', style: { 'curve-style': 'straight', 'overlay-opacity': 0, 'underlay-padding': 7, 'line-cap': 'butt', 'transition-property': 'line-color, width, line-opacity, underlay-opacity', 'transition-duration': 220, ...LINE.idle } as never },
        ...Object.entries(LINE).map(([k, style]) => ({ selector: `edge[look = "${k}"]`, style: style as never })),
        { selector: 'edge[?focus]', style: { 'underlay-color': '#f6bd41', 'underlay-opacity': 0.3 } },
        { selector: 'edge[?picked]', style: { 'line-color': '#62c6e6', width: 5 } },
      ],
    })
    cy.current = c
    const sync = () => {
      const el = layer.current
      if (!el) return
      for (const plate of el.children as unknown as HTMLElement[]) {
        const item = c.getElementById(plate.dataset.key!)
        if (item.empty()) { plate.style.visibility = 'hidden'; continue }
        const p = item.isNode() ? item.renderedPosition() : (item as unknown as { renderedMidpoint(): { x: number; y: number } }).renderedMidpoint()
        if (!p || Number.isNaN(p.x)) { plate.style.visibility = 'hidden'; continue }
        plate.style.visibility = ''
        plate.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) ${plate.dataset.name ? SHIFT[sides.current[item.id()] ?? 'below'] : 'translate(-50%, -50%)'}`
      }
    }
    c.on('render', sync)
    c.on('dragpan scrollzoom pinchzoom', () => setMoved(true))
    c.on('tap', (e) => {
      const h = handlers.current
      if (e.target === c) { const p = unplace(e.position); h.onEmpty?.(p.x, p.y) }
      else if (e.target.isNode()) h.onVertex?.(e.target.id())
      else h.onEdge?.(e.target.id())
    })
    c.on('dragfree', 'node', (e) => { const p = unplace((e.target as NodeSingular).position()); handlers.current.onMove?.(e.target.id(), p.x, p.y) })
    const ro = new ResizeObserver(() => { c.resize(); setNarrow(tight(box.current!)); fit.current() })
    ro.observe(box.current!)
    return () => { ro.disconnect(); c.destroy(); cy.current = null }
  }, [])

  useEffect(() => { cy.current?.autoungrabify(!movable) }, [movable])
  useEffect(() => { cy.current?.userPanningEnabled(!!free); cy.current?.userZoomingEnabled(!!free) }, [free])

  // bring the elements in line with the graph
  const first = useRef(true)
  useLayoutEffect(() => {
    const c = cy.current!
    c.batch(() => {
      const keep = new Set([...graph.vertices.map((v) => v.id), ...graph.edges.map((e) => e.id)])
      c.elements().forEach((el) => { if (!keep.has(el.id())) el.remove() })
      for (const v of graph.vertices) {
        const n = c.getElementById(v.id)
        if (n.empty()) c.add({ group: 'nodes', data: { id: v.id }, position: place(v) })
        else if (!n.grabbed()) n.position(place(v))
      }
      for (const e of graph.edges) {
        const x = c.getElementById(e.id)
        if (!x.empty() && (x.data('source') !== e.u || x.data('target') !== e.v)) x.remove()
        if (c.getElementById(e.id).empty()) c.add({ group: 'edges', data: { id: e.id, source: e.u, target: e.v } })
      }
    })
    if (first.current) {
      first.current = false
      fit.current()
      const from = useApp.getState().handoff
      if (arriving && from && box.current) {
        useApp.setState({ handoff: null })
        const r = box.current.getBoundingClientRect(), z = c.zoom(), pan = c.pan()
        for (const v of graph.vertices) {
          const p = from[v.id]
          if (!p) continue
          const n = c.getElementById(v.id)
          const home = { ...n.position() }
          n.position({ x: (p.x - r.left - pan.x) / z, y: (p.y - r.top - pan.y) / z })
          n.animate({ position: home }, { duration: 800, easing: 'ease-in-out-cubic' })
        }
      }
    }
  }, [graph])

  useEffect(() => { if (!first.current) { fit.current(); setMoved(false) } }, [fitKey, names])

  useLayoutEffect(() => {
    const c = cy.current!
    c.batch(() => graph.edges.forEach((e) => {
      const l = edges?.[e.id]
      c.getElementById(e.id).data({ look: l?.state ?? 'idle', focus: l?.focus ?? false, picked: picked === e.id })
    }))
  }, [graph, edges, picked])

  const summary = useMemo(() => {
    const words = graph.edges.map((e) => `${e.u}–${e.v} coûte ${e.w}${edges?.[e.id] && edges[e.id].state !== 'idle' ? `, ${EDGE_WORDS[edges[e.id].state]}` : ''}`)
    return `Graphe à ${count(graph.vertices.length, 'sommet')} et ${count(graph.edges.length, 'arête')}. ${words.join('. ')}`
  }, [graph, edges])

  return (
    <div ref={box} className={`relative overflow-hidden ${className}`}>
      <div ref={canvas} className="h-full w-full" role="img" aria-label={summary} />
      {free && moved && <button className="btn absolute bottom-2.5 right-2.5 z-10" onClick={() => { fit.current(); setMoved(false) }}>Recentrer le graphe</button>}
      <div ref={layer} aria-hidden="true" className={narrow ? 'compact' : undefined}>
        {graph.edges.map((e) => (
          <div key={e.id} data-key={e.id} className="plate" style={{ zIndex: edges?.[e.id] && ['look', 'best', 'mark', 'tree'].includes(edges[e.id].state) ? 2 : 1 }}>
            <WeightPlate weight={e.w} look={edges?.[e.id]} />
          </div>
        ))}
        {graph.vertices.map((v) => (
          <div key={v.id} data-key={v.id} className="plate" style={{ zIndex: 3 }}>
            <VertexPlate id={v.id} state={picked === v.id ? 'picked' : vertices?.[v.id]} root={groups?.[v.id]} colour={groups ? groupColour(graph, groups[v.id]) : undefined} />
          </div>
        ))}
        {names && graph.vertices.filter((v) => v.label !== v.id).map((v) => (
          <div key={`name ${v.id}`} data-key={v.id} data-name="1" className="plate vertex-name">{v.label}</div>
        ))}
      </div>
    </div>
  )
}
