import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import type { Graph } from '../engine/types'
import { BOARD, facility } from './facilities'
import { FOV, lerp, smooth, type Rig } from './rig'
import { buildAirport, type AirportData, type AirportScene } from './scene'

/** Refs of the HTML and SVG elements that follow points of the 3D scene. */
export interface Marks {
  vertex: Record<string, HTMLElement | null>
  leader: Record<string, SVGLineElement | null>
  edge: Record<string, SVGLineElement | null>
  weight: Record<string, HTMLElement | null>
  tape: HTMLElement | null
  compass: SVGElement | null
  root: HTMLElement | null
}

const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches

function World({ data, ground, graph, rig, marks, picked, small, onLevel }: { data: AirportData; ground: THREE.Texture; graph: Graph; rig: Rig; marks: RefObject<Marks>; picked: string | null; small: boolean; onLevel: (t: number) => void }) {
  const { gl, size, camera, setDpr } = useThree()
  const scene = useRef<AirportScene | null>(null)
  const world = useMemo(() => (scene.current = buildAirport(data, ground, small)), [data, ground, small])
  useEffect(() => () => world.dispose(), [world])

  useEffect(() => {
    // the light does not move, so its shadows are computed once
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl, world])

  // frame of the last level: the graph must fit between the overlays
  useEffect(() => {
    const tall = size.height > size.width * 1.1
    const xs = graph.vertices.map((v) => v.x), ys = graph.vertices.map((v) => v.y)
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
    const w = (Math.max(...xs) - Math.min(...xs)) * BOARD.scale, h = (Math.max(...ys) - Math.min(...ys)) * BOARD.scale
    const pad = tall ? { x: 34, top: 78, bottom: 330 } : size.width > 900 ? { x: 110, top: 70, bottom: 190 } : { x: 70, top: 60, bottom: 220 }
    const [gw, gh] = tall ? [h, w] : [w, h]
    const freeW = Math.max(120, size.width - 2 * pad.x), freeH = Math.max(120, size.height - pad.top - pad.bottom)
    const perPixel = Math.max(gw / freeW, gh / freeH)
    const r = (perPixel * size.height) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
    const shift = ((pad.bottom - pad.top) / 2) * perPixel // move the drawing up to clear the panel at the bottom
    const centre = { u: BOARD.u + cx * BOARD.scale, v: BOARD.v + cy * BOARD.scale }
    rig.aspect = size.width / size.height
    rig.board = tall ? { u: centre.u + shift, v: centre.v, r, tall } : { u: centre.u, v: centre.v - shift, r, tall }
  }, [graph, size.width, size.height])

  const p = useMemo(() => new THREE.Vector3(), [])
  const project = (u: number, y: number, v: number) => {
    p.set(u, y, -v).project(camera)
    return { x: (p.x * 0.5 + 0.5) * size.width, y: (-p.y * 0.5 + 0.5) * size.height, seen: p.z < 1 }
  }
  const level = useRef(-1)
  const pace = useRef({ frames: -40, time: 0 }) // the first frames compile shaders and do not count
  const pickedRef = useRef(picked)
  pickedRef.current = picked

  useFrame(({ clock }, dt) => {
    const now = clock.elapsedTime
    // a slow graphics card gets fewer pixels, so the camera keeps moving smoothly
    const tempo = pace.current
    if (++tempo.frames > 0 && dt < 0.5) tempo.time += dt
    if (tempo.frames >= 50) {
      const ratio = gl.getPixelRatio()
      if (tempo.time / tempo.frames > 0.036 && ratio > 0.8) setDpr(Math.max(0.8, ratio * 0.75))
      Object.assign(tempo, { frames: 0, time: 0 })
    }
    rig.update(camera as THREE.PerspectiveCamera, performance.now() / 1000, Math.min(dt, 0.1))
    const t = rig.t
    const fade = smooth(0.43, 0.7, t), flat = smooth(0.48, 0.72, t)
    world.update({ fade, flat, glow: smooth(0.12, 0.3, t) * (1 - smooth(0.6, 0.76, t)) * (1 - 0.75 * rig.near), wire: smooth(0.4, 0.56, t) * lerp(0.75, 0.16, smooth(0.72, 0.95, t)), time: now, picked, motion })
    world.lamp.uniforms.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
    if (!rig.moving && level.current === t) return
    level.current = t
    onLevel(t)

    // plates, lines and costs on top of the scene
    const m = marks.current!, morph = smooth(0.48, 0.82, t), tags = Math.max(smooth(0.1, 0.22, t), rig.near), draw = smooth(0.74, 0.95, t)
    const at: Record<string, { x: number; y: number }> = {}
    for (const v of graph.vertices) {
      const f = facility(v.id), el = m.vertex[v.id], line = m.leader[v.id]
      // in a close-up the label comes down to the roof
      const rise = lerp(lerp(f.tag, 2, smooth(0.5, 0.72, t)), f.top + 24, rig.near), lean = (1 - rig.near) * (1 - morph)
      const u = lerp(f.u, BOARD.u + v.x * BOARD.scale, morph) + (f.lean?.[0] ?? 0) * lean, w = lerp(f.v, BOARD.v + v.y * BOARD.scale, morph) + (f.lean?.[1] ?? 0) * lean
      const a = project(u, rise, w)
      // a narrow screen cannot show all eight places: a marker beyond the edge waits at the edge, its line points to the place
      if (rig.board.tall && a.seen) a.x = Math.min(size.width - 26, Math.max(26, a.x))
      at[v.id] = a
      if (el) { el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`; const o = a.seen ? tags * (pickedRef.current && pickedRef.current !== v.id ? 1 - rig.near : 1) : 0; el.style.opacity = o.toFixed(3); el.style.visibility = o < 0.02 ? 'hidden' : '' }
      if (line) {
        const b = project(f.u, f.top * (1 - flat), f.v), o = tags * (1 - smooth(0.5, 0.66, t)) * (pickedRef.current && pickedRef.current !== v.id ? 1 - rig.near : 1)
        line.setAttribute('x1', a.x.toFixed(1)); line.setAttribute('y1', a.y.toFixed(1)); line.setAttribute('x2', b.x.toFixed(1)); line.setAttribute('y2', b.y.toFixed(1)); line.style.opacity = String(o)
      }
    }
    graph.edges.forEach((e, i) => {
      const a = at[e.u], b = at[e.v], line = m.edge[e.id], chip = m.weight[e.id]
      const grown = smooth(0, 1, draw * 1.9 - (i / graph.edges.length) * 0.9)
      if (line) { line.setAttribute('x1', a.x.toFixed(1)); line.setAttribute('y1', a.y.toFixed(1)); line.setAttribute('x2', lerp(a.x, b.x, grown).toFixed(1)); line.setAttribute('y2', lerp(a.y, b.y, grown).toFixed(1)); line.style.opacity = grown > 0.001 ? '1' : '0' }
      if (chip) { chip.style.transform = `translate(${((a.x + b.x) / 2).toFixed(1)}px, ${((a.y + b.y) / 2).toFixed(1)}px) translate(-50%, -50%)`; chip.style.opacity = String(smooth(0.55, 1, grown)) }
    })
    if (m.tape) m.tape.style.setProperty('--t', t.toFixed(4))
    if (m.compass) {
      const c = project(0, 0, 0), n = project(-100 * Math.cos(0.2789), 0, 100 * Math.sin(0.2789)) // true north in the model
      m.compass.style.transform = `rotate(${Math.atan2(n.x - c.x, c.y - n.y)}rad)`
    }
  })

  return <primitive object={world.group} />
}

export default function Stage(props: { data: AirportData; ground: THREE.Texture; graph: Graph; rig: Rig; marks: RefObject<Marks>; picked: string | null; onLevel: (t: number) => void; onReady: () => void; awake: boolean }) {
  const small = Math.min(innerWidth, innerHeight) < 560
  return (
    <Canvas className="!absolute inset-0" shadows="percentage" frameloop={props.awake ? 'always' : 'never'} dpr={small ? [1, 1.6] : [1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }} camera={{ fov: FOV, near: 12, far: 24000, position: [0, 900, 3000] }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.NeutralToneMapping
        gl.toneMappingExposure = 0.95
        scene.fog = new THREE.Fog('#c7abab', 1800, 11500)
        if (import.meta.env.DEV || location.hostname === '127.0.0.1') (window as unknown as { gl: unknown }).gl = gl
        requestAnimationFrame(() => requestAnimationFrame(props.onReady))
      }}>
      <World data={props.data} ground={props.ground} graph={props.graph} rig={props.rig} marks={props.marks} picked={props.picked} small={small} onLevel={props.onLevel} />
    </Canvas>
  )
}
