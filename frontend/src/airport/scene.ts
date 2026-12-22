import * as THREE from 'three'
import { FACILITIES } from './facilities'
import { lampMaterial, skyMaterial, surface, uniforms } from './materials'
import { KIND, Mesher, outline, type Poly } from './mesher'

export interface AirportData {
  runways: { id: string; a: [number, number]; b: [number, number]; len: number; w: number; names: [string, string] }[]
  taxi: Poly[]; old: Poly[]; apron: Poly[]; road: Poly[]; park: Poly[]; grass: Poly[]; wood: Poly[]; ind: Poly[]
  bld: (Poly & { k: string; z: number })[]
  T1: number[]; T2: number[]; T3: number[]; station: number[]; newTerminal: number[]
  lines: Record<string, number[]>
  trees: number[]; treesFar: number[]; palms: number[]; cars: number[]
}

const SUN = new THREE.Vector3(0.62, 0.36, 0.78).normalize() // low in the south-west, behind the first camera position

/** Small repeatable random numbers, so the model looks the same on every visit. */
function random(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
}
const grown = ([u0, u1, v0, v1]: readonly number[], by: number): Poly => ({ o: [u0 - by, v0 - by, u1 + by, v0 - by, u1 + by, v1 + by, u0 - by, v1 + by] })

function ready(g: THREE.BufferGeometry, kind: number, colour: THREE.ColorRepresentation = '#ffffff') {
  const n = g.getAttribute('position').count, c = new THREE.Color(colour)
  g.setAttribute('color', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3))
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 2 ? kind : 0)), 3))
  return g
}

// ------------------------------------------------------------------ ground
function pavement(d: AirportData) {
  const m = new Mesher()
  m.paint('#646b3d'); d.grass.forEach((p) => m.top(p, 0, KIND.field))
  m.paint('#38442a'); d.wood.forEach((p) => m.top(p, 0, KIND.field))
  m.paint('#5f6061'); d.road.forEach((p) => m.top(p, 0, KIND.asphalt))
  m.paint('#6d6e6c'); d.park.forEach((p) => m.top(p, 0, KIND.asphalt))
  m.paint('#8b887e'); m.top({ o: [-800, 632, -742, 615, -700, 612, -655, 618, -600, 640, -560, 700, -240, 700, -232, 640, -232, 606, -800, 606] }, 0, KIND.concrete)
  m.paint('#aaa598'); d.apron.forEach((p) => m.top(p, 0, KIND.concrete))
  m.paint('#75756a'); d.old.forEach((p) => m.top(p, 0, KIND.asphalt))
  m.paint('#72736f'); d.taxi.forEach((p) => m.top(p, 0, KIND.asphalt))
  // taxiway centre lines
  m.paint('#c79a2c')
  for (const [k, l] of Object.entries(d.lines)) if (!k.startsWith('old')) m.ribbon(l, 0.9, 0)
  for (const r of d.runways) {
    const v = r.a[1], u0 = r.a[0], u1 = r.b[0]
    m.paint('#6a6b69').mark(u0 - 60, u1 + 60, v - 30, v + 30, 0, KIND.asphalt)
    m.paint('#5c605b').mark(u0, u1, v - 22.5, v + 22.5, 0, KIND.runway)
    m.paint('#e4e2da')
    m.mark(u0, u1, v + 20.6, v + 21.6).mark(u0, u1, v - 21.6, v - 20.6)
    for (let u = u0 + 130; u < u1 - 130; u += 50) m.mark(u, u + 30, v - 0.5, v + 0.5)
    for (const [end, dir] of [[u0, 1], [u1, -1]] as const) {
      const q = (a: number, b: number, c: number, e: number) => m.mark(Math.min(end + dir * a, end + dir * b), Math.max(end + dir * a, end + dir * b), v + c, v + e)
      for (let i = 0; i < 6; i++) { q(6, 36, 2.6 + i * 3, 4.4 + i * 3); q(6, 36, -4.4 - i * 3, -2.6 - i * 3) }
      q(400, 460, 7, 16); q(400, 460, -16, -7)
      for (const [at, bars] of [[150, 3], [300, 2], [600, 2], [750, 1], [900, 1]] as const) for (let i = 0; i < bars; i++) { q(at, at + 22.5, 7 + i * 3.4, 9.2 + i * 3.4); q(at, at + 22.5, -9.2 - i * 3.4, -7 - i * 3.4) }
    }
  }
  return m.build()
}

/** Runway designators, painted 30 m ahead of the threshold like the real ones. */
function designators(d: AirportData) {
  const group = new THREE.Group()
  for (const r of d.runways) for (const [name, end, dir] of [[r.names[0], r.a[0], 1], [r.names[1], r.b[0], -1]] as const) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256
    const x = c.getContext('2d')!
    x.fillStyle = '#e4e2da'; x.textAlign = 'center'; x.font = 'bold 118px Arial, sans-serif'
    x.save(); x.scale(0.92, 1); x.fillText(name.slice(0, 2), 70, 110); x.fillText(name.slice(2), 70, 232); x.restore()
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const mesh = new THREE.Mesh(ready(new THREE.PlaneGeometry(17, 36), KIND.plain), surface({ map: t, transparent: true, depthTest: false, depthWrite: false }))
    mesh.rotation.set(-Math.PI / 2, 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2)
    mesh.position.set(end + dir * 66, 0, -r.a[1]); mesh.renderOrder = -7; mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}

// ------------------------------------------------------------------ buildings
const ROAD_DECK = [-826, 690, -806, 660, -785, 641, -762, 626, -735, 616.5, -700, 612, -665, 616, -630, 630, -592, 650, -555, 663, -525, 668.5, -495, 667.5, -470, 660.5, -445, 647, -425, 638.5, -400, 635, -250, 635, -222, 640, -190, 649, -160, 668]

function deck(m: Mesher, line: number[], width: number, y: number) {
  const left: number[] = [], right: number[] = [], n = line.length / 2
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1)
    const dx = line[b * 2] - line[a * 2], dy = line[b * 2 + 1] - line[a * 2 + 1], l = Math.hypot(dx, dy)
    left.push(line[i * 2] - (dy / l) * width / 2, line[i * 2 + 1] + (dx / l) * width / 2)
    right.unshift(line[i * 2] + (dy / l) * width / 2, line[i * 2 + 1] - (dx / l) * width / 2)
  }
  const poly = { o: [...left, ...right] }
  m.paint('#b9b6ac').walls(poly, y - 1.6, y + 0.9)
  m.paint('#54565a').top(poly, y, KIND.asphalt)
  m.paint('#a5a298')
  for (let i = 1; i < n - 1; i++) m.box(line[i * 2], line[i * 2 + 1], 0, 2, 2, y - 1.6)
}

function jetway(m: Mesher, u: number, docked: boolean) {
  m.paint('#d8d8d3').box(u, 497, 4.2, 4.2, 20, 3.4, 0, KIND.windows, '#c9c9c4')
  m.paint('#b9bab8').tube(u, 485, 0, 8.2, 2.9, 2.9, 14)
  const arm = (angle: number, length: number) => {
    const du = Math.sin(angle), dv = -Math.cos(angle)
    m.paint('#e1e1dc').box(u + du * length / 2, 485 + dv * length / 2, 3.8, 3.1, length, 3.1, angle, KIND.windows, '#cdcdc8')
    m.paint('#3c4046').box(u + du * (length - 3), 485 + dv * (length - 3), 0, 2.4, 1.2, 3.8, 0)
    m.paint('#e08a2e').box(u + du * (length + 1.4), 485 + dv * (length + 1.4), 3.5, 3.9, 2.6, 3.6, angle)
  }
  arm(docked ? 0.87 : 0.16, docked ? 21 : 15)
  arm(-0.14, 15)
}

/** Terminals 1 and 2. Outlines are mapped; heights, façades and roofs are modelled after public photographs. */
function terminal(m: Mesher, d: AirportData) {
  // Terminal 1: glass base, white deck, a run of shell vaults
  m.paint('#d9dad6').solid({ o: d.T1 }, 0, 10.5, KIND.glass, '#b9bab5')
  const t1Upper: Poly = { o: [-838, 551, -792, 611, -762, 603, -735, 596, -702, 593, -666, 597, -636, 606, -600, 620, -580, 590, -578, 520, -640, 516, -690, 519, -730, 516, -800, 509] }
  m.paint('#dcdcd7').solid(t1Upper, 10.5, 16, KIND.glass, '#c6c6c0')
  const edge = [[-805, 604], [-780, 600], [-760, 594], [-735, 587], [-702, 584], [-666, 588], [-636, 597], [-605, 610]]
  const land = (u: number) => { for (let i = 1; i < edge.length; i++) if (u <= edge[i][0]) { const [a, b] = [edge[i - 1], edge[i]]; return a[1] + ((u - a[0]) / (b[0] - a[0])) * (b[1] - a[1]) } return 610 }
  m.paint('#f0eee8'); for (let u = -796; u <= -596; u += 20) m.vault(u, 516, land(u) + 3, 20, 16, 4.2, 0.5)
  // Terminal 2: long white block with fins on the airside and a green edge, as seen from the runway
  m.paint('#e9e8e3').solid({ o: d.T2 }, 0, 12.6, KIND.glass, '#bfc0bb')
  m.paint('#f1f0eb').walls({ o: [-562, 506.2, -187.4, 506.2, -187.4, 507.4, -562, 507.4] }, 0, 12.6, KIND.fins)
  m.paint('#2f8f66').box(-374.7, 506.5, 12.6, 375, 1.6, 1.1)
  const t2Upper: Poly = { o: [-548, 640, -505, 648, -470, 640, -440, 621, -400, 613, -201, 613, -201, 532, -548, 532] }
  m.paint('#dfdfda').solid(t2Upper, 12.6, 17.2, KIND.glass, '#d5d5cf')
  m.paint('#f3f2ed'); for (let u = -528; u < -208; u += 24) { m.box(u, 572, 17.2, 13, 56, 2.2, 0, KIND.plain, '#eeede8'); m.box(u + 5, 572, 19.4, 3.2, 56, 1.5) }
  // kerbside canopy: curved steel bays on blue columns
  for (let u = -430; u < -236; u += 21) { m.paint('#aeb9c4').vault(u, 628, 655, 21, 14.6, 3.2, 0.4); m.paint('#5f86a8'); for (const v of [632, 651]) m.tube(u - 10.5, v, 6, 14.8, 0.45, 0.45, 8) }
  deck(m, ROAD_DECK, 13, 6.4)
  for (const u of [-858, -812, -726, -641, -560, -475, -389.5, -304, -218.5]) jetway(m, u, u !== -858 && u !== -641)
  // Terminal 3 and the railway station
  m.paint('#e2dfd5').solid({ o: d.T3 }, 0, 9, KIND.windows, '#b7b5ac'); m.paint('#eeece5').box(264, 585, 9, 70, 34, 2.4, 0, KIND.glass, '#d3d2cb')
  m.paint('#cfcac0').solid({ o: d.station }, 0, 5.6, KIND.glass, '#a9a79e')
  for (let v = 735; v < 930; v += 20) m.paint('#c3ccd3').vault(-516.5, v - 10, v + 10, 40, 5.6, 4.4, 0.35)
}

function stock(m: Mesher, d: AirportData) {
  const rnd = random(5)
  const walls: Record<string, string[]> = { hangar: ['#c9cdd0', '#bcc3c8'], cargo: ['#cfccc1', '#c3c6c4'], ind: ['#c6c2b6', '#b5b9bb', '#d4d0c5', '#a9b0b5'], shed: ['#c8c5ba', '#b6b8b6'], bld: ['#ddd6c7', '#d2c9b8', '#e4dfd3', '#c9c2b4'] }
  for (const b of d.bld) {
    const xs = b.o.filter((_, i) => i % 2 === 0), ys = b.o.filter((_, i) => i % 2 === 1)
    const u = (Math.min(...xs) + Math.max(...xs)) / 2, v = (Math.min(...ys) + Math.max(...ys)) / 2, lu = Math.max(...xs) - Math.min(...xs), lv = Math.max(...ys) - Math.min(...ys)
    const tone = walls[b.k][Math.floor(rnd() * walls[b.k].length)]
    const kind = b.k === 'hangar' ? KIND.hangar : b.k === 'bld' ? KIND.windows : KIND.cladding
    m.paint(tone).solid(b, 0, b.z, kind, new THREE.Color(tone).multiplyScalar(0.8))
    if (b.k === 'hangar' && b.o.length <= 10) { m.paint('#b4bbc1'); const bays = Math.max(1, Math.round(lu / 66)); for (let i = 0; i < bays; i++) m.vault(u - lu / 2 + (i + 0.5) * (lu / bays), v - lv / 2, v + lv / 2, lu / bays, b.z - 0.2, 5, 0.6) }
    else if (b.k === 'cargo' || (b.k === 'ind' && lu * lv > 2500)) { m.paint('#dfe3e2'); for (let x = u - lu / 2 + 10; x < u + lu / 2 - 6; x += 17) if (b.o.length <= 12 || b.k === 'cargo') m.box(x, v, b.z, 3.4, lv * 0.5, 0.9) }
    else if (lu * lv > 350) { m.paint('#a9aba8'); for (let i = 0; i < 2 + rnd() * 3; i++) m.box(u + (rnd() - 0.5) * lu * 0.35, v + (rnd() - 0.5) * lv * 0.35, b.z, 2.5 + rnd() * 3, 2 + rnd() * 2, 1.2 + rnd()) }
  }
}

function tower(m: Mesher) {
  const [u, v] = [104, 552]
  m.paint('#d8d5cb').tube(u, v, 0, 29, 4.6, 3.5, 20)
  m.paint('#8fa3b3'); for (let y = 6; y < 28; y += 5.4) m.tube(u, v, y, y + 1.1, 4.75 - y * 0.035, 4.7 - y * 0.035, 20, 0, false)
  m.paint('#e6e3da').tube(u, v, 29, 32, 3.6, 7.4, 20).tube(u, v, 32, 33, 7.6, 7.6, 20)
  m.paint('#2a3c4c').tube(u, v, 33, 37.6, 6.4, 7.6, 20, KIND.glass)
  m.paint('#f0eee7').tube(u, v, 37.6, 38.8, 8.3, 8.3, 20)
  m.paint('#9aa4ab').tube(u, v, 38.8, 40.4, 2.2, 1.8, 10).tube(u, v, 40.4, 47, 0.16, 0.1, 5)
}

function fireStation(m: Mesher) {
  m.paint('#b23a33'); for (let i = 0; i < 6; i++) m.box(-82 + i * 8.4, 529.4, 0.2, 6, 0.6, 5.4)
  for (let i = 0; i < 3; i++) { m.paint('#c5d63a').box(-78 + i * 13, 517, 0.8, 3, 11, 2.6); m.paint('#1f2a33').box(-78 + i * 13, 512.4, 2.2, 2.9, 1.6, 1.1); m.paint('#16181b').box(-78 + i * 13, 517, 0, 2.6, 9, 0.8) }
}

/** The three buildings that only exist in the exercise. */
function invented(m: Mesher) {
  m.paint('#7f8377'); m.mark(-1204, -1096, 808, 892, 0.15, KIND.concrete); m.mark(1003, 1127, 716, 804, 0.15, KIND.concrete); m.mark(200, 312, -842, -758, 0.15, KIND.concrete)
  m.paint('#dfe2e3').box(-1150, 850, 0, 78, 48, 8, 0, KIND.glass, '#c7cbcc').box(-1146, 852, 8, 58, 34, 8.4, 0.2, KIND.glass, '#dfe2e3')
  m.paint('#eceeee').box(-1146, 852, 16.4, 62, 38, 0.9, 0.2); m.paint('#9fa8ae').tube(-1128, 858, 17.3, 24, 0.3, 0.2, 6).box(-1158, 850, 17.3, 12, 8, 2.2, 0.2)
  m.paint('#5d6873').box(1065, 760, 0, 96, 58, 12.5, 0, KIND.cladding, '#7b858e')
  m.paint('#4cc7ea'); for (const y of [3.4, 8.4]) m.box(1065, 730.6, y, 92, 0.5, 0.5, 0, KIND.light)
  m.paint('#aab3ba'); for (let i = 0; i < 7; i++) for (const v of [748, 772]) m.tube(1026 + i * 13, v, 12.5, 15.4, 4, 3.6, 12)
  m.paint('#d9d6cd').tube(250, -800, 0, 25, 4.8, 3.8, 18).tube(250, -800, 25, 26.2, 6.8, 6.8, 18).box(282, -802, 0, 24, 20, 6, 0, KIND.windows, '#b9b7ae')
  m.paint('#f1f1ee').add(new THREE.IcosahedronGeometry(7.4, 3), new THREE.Matrix4().makeTranslation(282, 11.5, 802))
}

/** Planned terminal west of the runways: mapped outline, shown as a building site. */
function site(m: Mesher, d: AirportData) {
  m.paint('#a08a68'); m.top({ o: [-1980, -1020, -1110, -1020, -1110, -1750, -1980, -1750] }, 0.1, KIND.field)
  m.paint('#b9b3a6').solid({ o: d.newTerminal }, 0, 3.2, KIND.plain, '#b4ad9f')
  const rnd = random(3); m.paint('#8d8a82')
  for (let u = -1770; u < -1380; u += 32) for (let v = -1600; v < -1180; v += 36) if (rnd() < 0.75) m.box(u, v, 3.2, 1.6, 1.6, 5 + rnd() * 4)
  for (const [u, v, a] of [[-1660, -1330, 0.5], [-1450, -1480, 2.4], [-1880, -1200, -0.6]] as const) {
    m.paint('#d4a13a').box(u, v, 0, 2, 2, 46).box(u + Math.cos(a) * 16, v + Math.sin(a) * 16, 46, 62, 1.6, 1.6, a); m.paint('#6d6d6a').box(u - Math.cos(a) * 12, v - Math.sin(a) * 12, 43.5, 5, 3, 2.6, a)
  }
}

// ------------------------------------------------------------------ aircraft
function airliner() {
  const body = new Mesher().paint('#eef0f1')
  const rings: [x: number, r: number, y: number][] = [[19.6, 0.05, 3.2], [19, 0.75, 3.2], [17.8, 1.35, 3.35], [15.8, 1.82, 3.55], [13, 1.98, 3.7], [-8, 1.98, 3.7], [-13, 1.6, 4.05], [-17, 0.85, 4.6], [-19.6, 0.22, 5]]
  const pts = 14, pos: number[] = [], idx: number[] = []
  rings.forEach(([x, r, y], i) => {
    for (let j = 0; j <= pts; j++) { const a = (j / pts) * Math.PI * 2; pos.push(x, y + Math.sin(a) * r, Math.cos(a) * r) }
    if (i) for (let j = 0; j < pts; j++) { const a = (i - 1) * (pts + 1) + j, b = i * (pts + 1) + j; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  })
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setIndex(idx); hull.computeVertexNormals()
  const I = new THREE.Matrix4()
  body.add(hull, I)
  // wings and tailplane as thin tapered slabs
  const slab = (root: [number, number, number], tip: [number, number, number], chordRoot: number, chordTip: number, t: number) => {
    const g = new THREE.BufferGeometry(), [x0, y0, z0] = root, [x1, y1, z1] = tip
    const c = [[x0, y0 + t, z0], [x0 - chordRoot, y0 + t, z0], [x1 - chordTip, y1 + t * 0.4, z1], [x1, y1 + t * 0.4, z1], [x0, y0 - t, z0], [x0 - chordRoot, y0 - t, z0], [x1 - chordTip, y1 - t * 0.4, z1], [x1, y1 - t * 0.4, z1]]
    const f = [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [3, 2, 6, 7], [4, 0, 3, 7], [1, 5, 6, 2]], p: number[] = []
    for (const [a, b, cc, d] of f) for (const k of z1 > z0 ? [a, cc, b, a, d, cc] : [a, b, cc, a, cc, d]) p.push(...c[k])
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g
  }
  body.paint('#d7dbde')
  for (const s of [1, -1]) {
    body.add(slab([5, 2.7, s * 1.5], [-5.2, 4, s * 17.4], 8, 1.7, 0.36), I).add(slab([-5.2, 4, s * 17.4], [-6.4, 6, s * 17.9], 1.7, 0.8, 0.1), I).add(slab([-14.2, 4.7, s * 0.5], [-17.6, 5.1, s * 7], 3.6, 1.3, 0.15), I)
    const eng = new THREE.CylinderGeometry(1.12, 0.92, 4.2, 14).rotateZ(Math.PI / 2)
    body.paint('#c9ced2').add(eng, new THREE.Matrix4().makeTranslation(3.9, 1.75, s * 5.7)).paint('#1c2126').add(new THREE.CircleGeometry(0.95, 14).rotateY(Math.PI / 2), new THREE.Matrix4().makeTranslation(6.04, 1.75, s * 5.7)).paint('#d7dbde')
    body.paint('#26303a'); const g = new THREE.BoxGeometry(22, 0.34, 0.06); body.add(g, new THREE.Matrix4().makeTranslation(1.5, 4.15, s * 1.95)).paint('#d7dbde')
    body.paint('#33383d').add(new THREE.BoxGeometry(1.1, 1.8, 0.5), new THREE.Matrix4().makeTranslation(-1.4, 0.9, s * 2.7)).paint('#d7dbde')
  }
  body.paint('#1d2730').add(new THREE.BoxGeometry(1.1, 0.6, 2.1), new THREE.Matrix4().makeTranslation(17, 4.3, 0)).paint('#33383d').add(new THREE.BoxGeometry(0.7, 1.8, 0.4), new THREE.Matrix4().makeTranslation(14, 0.9, 0))
  const fin = new Mesher()
  const tail = new THREE.BufferGeometry(), q = [[-11.8, 5.2], [-18.4, 5], [-20.2, 12.2], [-17.6, 12.2]]
  const tp: number[] = []
  for (const z of [0.2, -0.2]) for (const k of z > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) tp.push(q[k][0], q[k][1], z * (q[k][1] > 8 ? 0.4 : 1))
  tail.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tail.computeVertexNormals()
  fin.add(tail, I)
  return { body: body.build(), fin: fin.build() }
}

/** Parked aircraft: position, heading (0 = towards +u), size. */
function stands(): [u: number, v: number, heading: number, size: number][] {
  const UP = Math.PI / 2, DOWN = -Math.PI / 2
  const out: [number, number, number, number][] = [-812, -726, -560, -475, -389.5, -304, -218.5].map((u) => [u + 21, 455, UP, 1])
  const rnd = random(21)
  for (let u = -800; u < -180; u += 47) if (rnd() < 0.62) out.push([u, 292, DOWN, rnd() < 0.2 ? 1.25 : 1])
  for (let u = -60; u < 260; u += 50) if (rnd() < 0.6) out.push([u, 300, DOWN, 1])
  out.push([196, 478, UP, 0.8], [282, 478, UP, 1], [472, 352, UP, 1], [566, 358, UP, 1.45], [745, 352, UP, 1], [818, 352, UP, 1.45], [958, 352, UP, 1], [1216, 352, UP, 1])
  out.push([-1582, 345, UP, 1], [-1500, 345, UP, 1.3], [-1440, 345, UP, 1], [-1330, 345, UP, 1], [-1705, 360, 0.4, 0.8])
  for (let v = 905; v < 1520; v += 66) { if (rnd() < 0.65) out.push([1322, v, 2.7, 1]); if (rnd() < 0.65) out.push([1432, v + 20, 0.45, 1]) }
  return out
}
const TAILS = ['#b3343a', '#2f7d5b', '#274b7a', '#b3343a', '#c98a2b', '#b3343a', '#5d6b78', '#2f7d5b']

// ------------------------------------------------------------------ lights
function lamps(d: AirportData, masts: [number, number][]) {
  const pos: number[] = [], col: number[] = [], size: number[] = [], c = new THREE.Color()
  const put = (u: number, v: number, y: number, colour: string, s: number) => { pos.push(u, y, -v); c.setStyle(colour, THREE.LinearSRGBColorSpace); col.push(c.r, c.g, c.b); size.push(s) }
  for (const r of d.runways) {
    const v = r.a[1], [u0, u1] = [r.a[0], r.b[0]]
    for (let u = u0; u <= u1; u += 60) { put(u, v + 24, 0.8, '#ffe2b0', 3.4); put(u, v - 24, 0.8, '#ffe2b0', 3.4) }
    for (let u = u0 + 30; u < u1; u += 30) put(u, v, 0.4, '#fff3dc', 1.7)
    for (let k = -21; k <= 21; k += 4.2) { put(u0 - 2, v + k, 0.6, '#49ff9a', 2.6); put(u1 + 2, v + k, 0.6, '#ff4a42', 2.6) }
    for (const [end, dir, length] of [[u0, -1, r.id.startsWith('17L') ? 420 : 900], [u1, 1, 900]] as const) for (let k = 30; k <= length; k += 30) {
      for (const s of k === 300 ? [-15, -10, -5, 0, 5, 10, 15] : [-2, 0, 2]) put(end + dir * k, v + s, 1.5, '#fff0d6', 3)
    }
  }
  for (const [k, l] of Object.entries(d.lines)) {
    if (k.startsWith('old')) continue
    let left = 0
    for (let i = 2; i < l.length; i += 2) {
      const [x0, y0, x1, y1] = [l[i - 2], l[i - 1], l[i], l[i + 1]], len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len
      for (; left < len; left += 38) { const t = left / len, u = x0 + (x1 - x0) * t, v = y0 + (y1 - y0) * t; put(u + nx * 13, v + ny * 13, 0.5, '#3f7dff', 2.1); put(u - nx * 13, v - ny * 13, 0.5, '#3f7dff', 2.1); put(u, v, 0.4, '#3ddc84', 1.2) }
      left -= len
    }
  }
  for (const [u, v] of masts) for (const a of [-2.4, 0, 2.4]) put(u + a, v, 25.4, '#ffd9a0', 7)
  const street = (p: Poly, step: number, s: number) => {
    let left = 0
    for (let i = 0; i < p.o.length; i += 2) {
      const j = (i + 2) % p.o.length, [x0, y0, x1, y1] = [p.o[i], p.o[i + 1], p.o[j], p.o[j + 1]], len = Math.hypot(x1 - x0, y1 - y0)
      for (; left < len; left += step) put(x0 + ((x1 - x0) * left) / len, y0 + ((y1 - y0) * left) / len, 8, '#ffbe73', s)
      left -= len
    }
  }
  d.road.forEach((p) => street(p, 46, 3.6)); d.park.forEach((p) => street(p, 52, 3.2))
  put(104, 552, 47.2, '#ff3b30', -9); put(250, -800, 33, '#ff3b30', -8)
  for (const [u, v] of [[-1660, -1330], [-1450, -1480], [-1880, -1200]]) put(u, v, 49, '#ff3b30', -7)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1))
  return g
}

// ------------------------------------------------------------------ assembly
export interface AirportScene {
  group: THREE.Group
  sun: THREE.DirectionalLight
  lamp: THREE.ShaderMaterial
  /** fade: 0 real colours … 1 drawing board; flat: 0 full height … 1 plan; glow: emphasis of the eight facilities. */
  update(s: { fade: number; flat: number; glow: number; wire: number; time: number; picked: string | null; motion: boolean }): void
  dispose(): void
}

export function buildAirport(d: AirportData, ground: THREE.Texture, small: boolean): AirportScene {
  const group = new THREE.Group(), solids = new THREE.Group()
  const paint = surface()
  const mesh = (g: THREE.BufferGeometry, cast = true) => { const m = new THREE.Mesh(g, paint); m.castShadow = cast; m.receiveShadow = true; return m }

  // sky, ground and everything painted on it
  const sky = new THREE.Mesh(new THREE.SphereGeometry(16000, 48, 24), skyMaterial(SUN)); sky.renderOrder = -20; sky.frustumCulled = false
  ground.colorSpace = THREE.SRGBColorSpace; ground.anisotropy = 8
  const far = new THREE.Mesh(ready(new THREE.CircleGeometry(15500, 64), KIND.field, '#76704f'), surface({ depthWrite: false })); far.rotation.x = -Math.PI / 2; far.position.y = -2; far.renderOrder = -12
  const land = new THREE.Mesh(ready(new THREE.PlaneGeometry(8192, 8192), KIND.field), surface({ map: ground })); land.rotation.x = -Math.PI / 2; land.renderOrder = -10; land.receiveShadow = true
  // the pattern shader reads x/z, so bake the rotation in
  for (const m of [far, land]) { m.geometry.rotateX(-Math.PI / 2); m.rotation.x = 0 }
  const paved = new THREE.Mesh(pavement(d), surface({ depthTest: false, depthWrite: false })); paved.renderOrder = -8; paved.receiveShadow = true; paved.frustumCulled = false
  group.add(sky, far, land, paved, designators(d))

  // buildings
  const built = new Mesher()
  terminal(built, d); stock(built, d); tower(built); fireStation(built); invented(built); site(built, d)
  const masts: [number, number][] = []
  for (let u = -1120; u < 1340; u += 92) masts.push([u, u < -150 ? 247 : u < 330 ? 268 : 382])
  for (let u = -760; u < -200; u += 85) masts.push([u, 493])
  built.paint('#8d9296'); for (const [u, v] of masts) built.tube(u, v, 0, 25, 0.35, 0.22, 5).box(u, v, 25, 6, 0.8, 0.7)
  solids.add(mesh(built.build()))

  // aircraft
  const plane = airliner(), park = stands(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4()
  const fleet = new THREE.InstancedMesh(plane.body, paint, park.length + 1), fins = new THREE.InstancedMesh(plane.fin, paint, park.length + 1)
  const pose = (i: number, u: number, y: number, v: number, heading: number, size: number, pitch = 0) => {
    q.setFromAxisAngle(UP, heading); if (pitch) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), pitch))
    M.compose(new THREE.Vector3(u, y, -v), q, new THREE.Vector3(size, size, size)); fleet.setMatrixAt(i, M); fins.setMatrixAt(i, M)
  }
  park.forEach(([u, v, a, s], i) => { pose(i, u, 0, v, a, s); fins.setColorAt(i, new THREE.Color(TAILS[i % TAILS.length])) })
  const mover = park.length
  pose(mover, -1880, 0, -205.5, 0, 1); fins.setColorAt(mover, new THREE.Color(TAILS[0]))
  for (const m of [fleet, fins]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; solids.add(m) }

  // vegetation and cars
  const rnd = random(9)
  const scatter = (list: number[], stride: number, g: THREE.BufferGeometry, cast: boolean, set: (i: number, at: number) => THREE.Color | null, every = 1) => {
    const n = Math.floor(list.length / stride / every), m = new THREE.InstancedMesh(g, paint, n)
    for (let i = 0; i < n; i++) { const c = set(i, i * stride * every); m.setMatrixAt(i, M); if (c) m.setColorAt(i, c) }
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; solids.add(m)
  }
  const crown = ready(new THREE.IcosahedronGeometry(1, small ? 0 : 1), KIND.plain)
  { // roughen the crowns a little so they do not look like balls
    const p = crown.getAttribute('position'), v = new THREE.Vector3(), seen = new Map<string, number>()
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.toArray().map((x) => x.toFixed(2)).join(); if (!seen.has(k)) seen.set(k, 0.82 + rnd() * 0.34); v.multiplyScalar(seen.get(k)!); p.setXYZ(i, v.x, v.y, v.z) }
    crown.computeVertexNormals()
  }
  const greens = ['#46552d', '#3c4d2b', '#53612f', '#3a4a2c', '#4c5a33'].map((c) => new THREE.Color(c)), spin = new THREE.Quaternion()
  const tree = (list: number[], base: number) => (_: number, k: number) => {
    const s = base * list[k + 2], tall = s * (1.05 + rnd() * 0.5); spin.setFromAxisAngle(UP, rnd() * 6.3)
    M.compose(new THREE.Vector3(list[k], tall * 0.82, -list[k + 1]), spin, new THREE.Vector3(s, tall, s)); return greens[Math.floor(rnd() * greens.length)]
  }
  scatter(d.trees, 3, crown, true, tree(d.trees, 4.6), small ? 2 : 1)
  scatter(d.treesFar, 3, ready(new THREE.IcosahedronGeometry(1, 0), KIND.plain), false, tree(d.treesFar, 6), small ? 3 : 1)
  const palm = new Mesher(); palm.paint('#7a6a4f').tube(0, 0, 0, 8, 0.32, 0.22, 5); palm.paint('#5c6f35')
  for (let i = 0; i < 9; i++) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 2, 0.9, 0.45, 2, 0.9, -0.45, 2, 0.9, 0.45, 4.1, -0.6, 0, 2, 0.9, -0.45, 0, 0, 0, 2, 0.9, -0.45, 2, 0.9, 0.45, 2, 0.9, 0.45, 2, 0.9, -0.45, 4.1, -0.6, 0], 3)); g.computeVertexNormals()
    palm.add(g, new THREE.Matrix4().makeRotationY((i / 9) * 6.283).setPosition(0, 8, 0))
  }
  scatter(d.palms, 2, palm.build(), true, (_, k) => { spin.setFromAxisAngle(UP, rnd() * 6); M.compose(new THREE.Vector3(d.palms[k], 0, -d.palms[k + 1]), spin, new THREE.Vector3(1, 0.85 + rnd() * 0.3, 1)); return null })
  const car = new Mesher().paint('#ffffff').box(0, 0, 0.35, 1.8, 4.3, 0.75).paint('#333a41').box(0, -0.2, 1.1, 1.6, 2.3, 0.55).build()
  const paints = ['#e8e8e6', '#c9ccd0', '#2c3138', '#8b2f2f', '#35506e', '#9aa0a5'].map((c) => new THREE.Color(c))
  scatter(d.cars, 4, car, false, (_, k) => { spin.setFromAxisAngle(UP, d.cars[k + 2] ? 0 : Math.PI); M.compose(new THREE.Vector3(d.cars[k], 0, -d.cars[k + 1]), spin, new THREE.Vector3(1, 1, 1)); return paints[d.cars[k + 3]] }, small ? 3 : 1)

  // turning antenna of the (invented) radar centre
  const dish = new Mesher(); dish.paint('#d5dade').box(0, 0, 1.2, 15, 0.7, 3.4, 0).paint('#8f979d').tube(0, 0, 0, 1.6, 0.6, 0.6, 8)
  const antenna = mesh(dish.build(), false); antenna.position.set(250, 26.2, 800); solids.add(antenna)

  // lights
  const lamp = lampMaterial(), glowers = new THREE.Points(lamps(d, masts), lamp); glowers.frustumCulled = false; glowers.renderOrder = 5; solids.add(glowers)

  // outlines that carry the plan while the buildings sink away
  const lines: number[] = [], flatLines: number[] = []
  for (const b of d.bld) outline(lines, b, 0.4, b.z)
  for (const [o, z] of [[d.T1, 16], [d.T2, 17.2], [d.T3, 9], [d.station, 8]] as const) outline(lines, { o }, 0.4, z)
  for (const f of FACILITIES.filter((x) => x.invented)) outline(lines, grown(f.box, 0), 0.4, f.top)
  for (const r of d.runways) outline(flatLines, grown([r.a[0], r.b[0], r.a[1] - 22.5, r.a[1] + 22.5], 0), 0.5, 0.5)
  for (const p of [...d.taxi, ...d.apron]) outline(flatLines, p, 0.5, 0.5)
  outline(flatLines, { o: d.newTerminal }, 0.5, 0.5)
  const wire = (data: number[], colour: string) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(data, 3))
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0, depthTest: false, fog: false, toneMapped: false })); l.frustumCulled = false; l.renderOrder = 8; return l
  }
  const wires = wire(lines, '#79cdec'), plan = wire(flatLines, '#3f6f93'); solids.add(wires); group.add(plan)

  // veils that single out the eight facilities
  const veils = FACILITIES.map((f) => {
    const g = new Mesher().walls(grown(f.box, 3), 0, f.top + 9).build()
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uOn: { value: 0 }, uTint: { value: new THREE.Color().setStyle(f.invented ? '#b79bff' : '#4fd0f5', THREE.LinearSRGBColorSpace) }, uTop: { value: f.top + 9 } },
      vertexShader: 'attribute vec3 aInfo; varying vec2 vAt; void main() { vAt = aInfo.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vAt; uniform float uOn, uTop; uniform vec3 uTint; void main() { float h = vAt.y / uTop; float a = pow(max(0., 1. - h), 1.7) * .62; gl_FragColor = vec4(uTint * a * uOn, 1.); }',
    })
    const mesh_ = new THREE.Mesh(g, m); mesh_.renderOrder = 6; solids.add(mesh_)
    return { id: f.id, m }
  })
  group.add(solids)

  const sun = new THREE.DirectionalLight('#ffd2a3', 4.4); sun.position.copy(SUN).multiplyScalar(4000); sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -2300, right: 2300, top: 1500, bottom: -1500, near: 200, far: 9000 })
  sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2
  group.add(sun, sun.target, new THREE.HemisphereLight('#a9c1ea', '#7a6a50', 1.7))

  return {
    group, sun, lamp,
    update({ fade, flat, glow, wire: w, time, picked, motion }) {
      uniforms.uFade.value = fade
      uniforms.uTime.value = motion ? time : 0
      solids.scale.y = Math.max(0.002, 1 - flat)
      ;(wires.material as THREE.LineBasicMaterial).opacity = w
      ;(plan.material as THREE.LineBasicMaterial).opacity = w * 0.75
      wires.visible = plan.visible = w > 0.005
      for (const v of veils) v.m.uniforms.uOn.value = glow * (picked && picked !== v.id ? 0.35 : 1) + (picked === v.id ? 0.5 * (1 - fade) : 0)
      if (!motion) return
      antenna.rotation.y = time * 1.1
      // one departure every 50 seconds
      const t = time % 50, along = t < 4 ? 0 : 1.55 * (t - 4) ** 2, air = Math.max(0, along - 1500)
      const alt = air * 0.13 * Math.min(1, air / 500)
      pose(mover, Math.min(-1880 + along, 9000), alt, -205.5, 0, 1, Math.min(0.2, air / 1600))
      fleet.instanceMatrix.needsUpdate = fins.instanceMatrix.needsUpdate = true
    },
    dispose() {
      group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const x = m.material; (Array.isArray(x) ? x : x ? [x] : []).forEach((y) => y.dispose()) })
      ground.dispose()
    },
  }
}
