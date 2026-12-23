import * as THREE from 'three'

/** Polygon from the geometry file: flat list u, v, u, v, … with optional holes. Metres, runway-aligned. */
export interface Poly { o: number[]; h?: number[][] }

/** How a surface is drawn. The numbers are read by the shader in materials.ts. */
export const KIND = { plain: 0, windows: 1, glass: 2, hangar: 3, fins: 4, light: 5, cladding: 6, concrete: 7, asphalt: 8, runway: 9, field: 10 } as const
export type Kind = (typeof KIND)[keyof typeof KIND]

const ring = (flat: number[]) => {
  const out: THREE.Vector2[] = []
  for (let i = 0; i < flat.length; i += 2) out.push(new THREE.Vector2(flat[i], flat[i + 1]))
  return out
}
const ccw = (r: THREE.Vector2[]) => (THREE.ShapeUtils.area(r) < 0 ? r.slice().reverse() : r)

/**
 * Collects triangles for one large mesh. World axes: x = u (along the runways),
 * y = up, z = -v (v points from the runways to the terminals).
 */
export class Mesher {
  private pos: number[] = []
  private nor: number[] = []
  private col: number[] = []
  private info: number[] = []
  private idx: number[] = []
  private c = new THREE.Color()

  private vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, a: number, h: number, kind: Kind) {
    this.pos.push(x, y, z)
    this.nor.push(nx, ny, nz)
    this.col.push(this.c.r, this.c.g, this.c.b)
    this.info.push(a, h, kind)
    return this.pos.length / 3 - 1
  }

  paint(colour: THREE.ColorRepresentation) { this.c.set(colour); return this }

  /** Horizontal polygon. */
  top(poly: Poly, y: number, kind: Kind = 0) {
    const outer = ccw(ring(poly.o)), holes = (poly.h ?? []).map((h) => ccw(ring(h)).reverse())
    const all = [outer, ...holes].flat(), base = this.pos.length / 3
    for (const p of all) this.vertex(p.x, y, -p.y, 0, 1, 0, p.x, p.y, kind)
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer, holes)) this.idx.push(base + a, base + b, base + c)
    return this
  }

  /** Vertical walls around a polygon. */
  walls(poly: Poly, y0: number, y1: number, kind: Kind = 0) {
    const rings = [ccw(ring(poly.o)), ...(poly.h ?? []).map((h) => ccw(ring(h)).reverse())]
    for (const r of rings) {
      let along = 0
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], len = a.distanceTo(b)
        if (len < 0.01) continue
        const nx = (b.y - a.y) / len, nv = -(b.x - a.x) / len
        const k = this.pos.length / 3
        this.vertex(a.x, y0, -a.y, nx, 0, -nv, along, 0, kind)
        this.vertex(b.x, y0, -b.y, nx, 0, -nv, along + len, 0, kind)
        this.vertex(b.x, y1, -b.y, nx, 0, -nv, along + len, y1 - y0, kind)
        this.vertex(a.x, y1, -a.y, nx, 0, -nv, along, y1 - y0, kind)
        this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
        along += len
      }
    }
    return this
  }

  solid(poly: Poly, y0: number, y1: number, wall: Kind = 0, roof?: THREE.ColorRepresentation) {
    this.walls(poly, y0, y1, wall)
    if (roof !== undefined) this.paint(roof)
    return this.top(poly, y1)
  }

  /** Box with its base at y0. `turn` rotates it around the vertical axis (radians, counter-clockwise from above). */
  box(u: number, v: number, y0: number, lu: number, lv: number, h: number, turn = 0, wall: Kind = 0, roof?: THREE.ColorRepresentation) {
    const c = Math.cos(turn), s = Math.sin(turn)
    const corner = (a: number, b: number) => [u + a * c - b * s, v + a * s + b * c]
    return this.solid({ o: [...corner(-lu / 2, -lv / 2), ...corner(lu / 2, -lv / 2), ...corner(lu / 2, lv / 2), ...corner(-lu / 2, lv / 2)] }, y0, y0 + h, wall, roof)
  }

  /** Cone frustum or cylinder standing on y0. */
  tube(u: number, v: number, y0: number, y1: number, r0: number, r1: number, sides = 16, kind: Kind = 0, cap = true) {
    const base = this.pos.length / 3, slope = (r0 - r1) / Math.max(0.01, y1 - y0)
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = 1 / Math.hypot(1, slope)
      this.vertex(u + c * r0, y0, -v - s * r0, c * n, slope * n, -s * n, a * r0, 0, kind)
      this.vertex(u + c * r1, y1, -v - s * r1, c * n, slope * n, -s * n, a * r0, y1 - y0, kind)
      if (i) { const k = base + i * 2; this.idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1) }
    }
    if (cap && r1 > 0.05) {
      const centre = this.vertex(u, y1, -v, 0, 1, 0, 0, 0, 0), first = this.pos.length / 3
      for (let i = 0; i <= sides; i++) { const a = (i / sides) * Math.PI * 2; this.vertex(u + Math.cos(a) * r1, y1, -v - Math.sin(a) * r1, 0, 1, 0, 0, 0, 0) }
      for (let i = 0; i < sides; i++) this.idx.push(centre, first + i, first + i + 1)
    }
    return this
  }

  /** Curved roof: an arc across `width` (along u), running `depth` along v. */
  vault(u: number, v0: number, v1: number, width: number, y0: number, rise: number, thick = 0.5, kind: Kind = 0, steps = 10) {
    const at = (i: number) => { const t = i / steps; return [u - width / 2 + width * t, y0 + rise * Math.sin(Math.PI * t)] as const }
    for (const [dy, flip] of [[0, false], [-thick, true]] as const) {
      for (let i = 0; i < steps; i++) {
        const [xa, ya] = at(i), [xb, yb] = at(i + 1), len = Math.hypot(xb - xa, yb - ya)
        const nx = (-(yb - ya) / len) * (flip ? -1 : 1), ny = ((xb - xa) / len) * (flip ? -1 : 1), k = this.pos.length / 3
        this.vertex(xa, ya + dy, -v0, nx, ny, 0, xa, 0, kind); this.vertex(xb, yb + dy, -v0, nx, ny, 0, xb, 0, kind)
        this.vertex(xb, yb + dy, -v1, nx, ny, 0, xb, v1 - v0, kind); this.vertex(xa, ya + dy, -v1, nx, ny, 0, xa, v1 - v0, kind)
        this.idx.push(...(flip ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]))
      }
    }
    for (const [v, n] of [[v0, 1], [v1, -1]] as const) for (let i = 0; i < steps; i++) {
      const [xa, ya] = at(i), [xb, yb] = at(i + 1), k = this.pos.length / 3
      this.vertex(xa, ya - thick, -v, 0, 0, n, 0, 0, 0); this.vertex(xb, yb - thick, -v, 0, 0, n, 0, 0, 0)
      this.vertex(xb, yb, -v, 0, 0, n, 0, 0, 0); this.vertex(xa, ya, -v, 0, 0, n, 0, 0, 0)
      this.idx.push(...(n > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]))
    }
    return this
  }

  /** Flat strip that follows a line of points (u, v). */
  ribbon(line: number[], width: number, y: number, kind: Kind = 0) {
    const p = ring(line), n = p.length
    const side = p.map((q, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], d = b.clone().sub(a).normalize()
      return { q, nx: -d.y, ny: d.x }
    })
    const base = this.pos.length / 3
    let along = 0
    side.forEach(({ q, nx, ny }, i) => {
      if (i) along += q.distanceTo(p[i - 1])
      this.vertex(q.x + nx * width / 2, y, -(q.y + ny * width / 2), 0, 1, 0, along, width / 2, kind)
      this.vertex(q.x - nx * width / 2, y, -(q.y - ny * width / 2), 0, 1, 0, along, -width / 2, kind)
      if (i) { const k = base + i * 2; this.idx.push(k - 2, k - 1, k + 1, k - 2, k + 1, k) }
    })
    return this
  }

  /** Axis-aligned flat rectangle, for painted markings. */
  mark(u0: number, u1: number, v0: number, v1: number, y = 0, kind: Kind = 0) {
    return this.top({ o: [u0, v0, u1, v0, u1, v1, u0, v1] }, y, kind)
  }

  /** Copies another geometry in, transformed. */
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, kind: Kind = 0) {
    const base = this.pos.length / 3, p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z)
      this.col.push(this.c.r, this.c.g, this.c.b); this.info.push(0, 0, kind)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i))
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i)
    return this
  }

  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(this.info, 3))
    g.setIndex(this.idx)
    return g
  }
}

/** Outline of a building as line segments: floor, roof and corners. */
export function outline(out: number[], poly: Poly, y0: number, y1: number) {
  for (const flat of [poly.o, ...(poly.h ?? [])]) {
    const n = flat.length / 2
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [a, b, c, d] = [flat[i * 2], -flat[i * 2 + 1], flat[j * 2], -flat[j * 2 + 1]]
      out.push(a, y0, b, c, y0, d)
      if (y1 > y0) out.push(a, y1, b, c, y1, d, a, y0, b, a, y1, b)
    }
  }
}
