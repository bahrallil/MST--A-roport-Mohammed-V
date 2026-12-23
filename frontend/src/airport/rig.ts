import * as THREE from 'three'

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

interface Pose { u: number; v: number; r: number; tilt: number; turn: number }
const KEYS: { at: number; wide: Pose; tall: Pose }[] = [
  { at: 0, wide: { u: -240, v: 250, r: 2650, tilt: 71, turn: 30 }, tall: { u: 100, v: 250, r: 4000, tilt: 71, turn: 70 } },
  { at: 0.34, wide: { u: 0, v: 0, r: 2300, tilt: 60, turn: 10 }, tall: { u: 700, v: 430, r: 3300, tilt: 58, turn: 83 } },
  { at: 0.67, wide: { u: -40, v: 130, r: 2100, tilt: 32, turn: 4 }, tall: { u: 599, v: 305, r: 4718, tilt: 32, turn: 91 } },
  // the last pose is completed with `board`, which depends on the window
  { at: 1, wide: { u: 0, v: 0, r: 0, tilt: 0.02, turn: 0 }, tall: { u: 0, v: 0, r: 0, tilt: 0.02, turn: 90 } },
]
export const FOV = 36

/**
 * Camera control. A single number, `t`, runs from the whole airport (0) to the graph (1).
 * Wheel, pinch, slider and buttons all change it; dragging adds an offset that fades out
 * as the view becomes the flat drawing of the graph.
 */
export class Rig {
  t = 0
  turn = 0
  tilt = 0
  u = 0
  v = 0
  private goal = { t: 0, turn: 0, tilt: 0, u: 0, v: 0, near: 0 }
  /** Close-up of one building: 0 = normal flight path, 1 = in front of `spot`. */
  near = 0
  private spot: Pose = { u: 0, v: 0, r: 800, tilt: 64, turn: 20 }
  private flight: { from: number; to: number; start: number; seconds: number } | null = null
  /** Centre and camera height for the last level, set by the page so the graph fits the window. */
  board = { u: 0, v: 300, r: 2000, tall: false }
  moving = true
  altitude = 0
  /** Windows narrower than about 1.85 : 1 need more distance to show all facilities. */
  aspect = 1.85

  aim(t: number) { this.flight = null; this.goal.t = clamp(t); this.goal.near = 0 }
  fly(to: number, seconds: number, now: number) { this.flight = { from: this.t, to: clamp(to), start: now, seconds: Math.max(0.01, seconds) }; this.goal.t = clamp(to); this.goal.near = 0; if (to < 0.01 || to > 0.9) this.home() }
  home() { Object.assign(this.goal, { turn: 0, tilt: 0, u: 0, v: 0 }) }
  orbit(dTurn: number, dTilt: number) { this.goal.turn += dTurn; this.goal.tilt = clamp(this.goal.tilt + dTilt, -50, 24) }
  pan(du: number, dv: number) { this.goal.u = clamp(this.goal.u + du, -1900, 1900); this.goal.v = clamp(this.goal.v + dv, -1200, 1200) }
  /** Fly up to one building, or back. */
  visit(spot: Pose) { this.home(); if (this.near < 0.05) this.spot = { ...spot }; else this.next = { ...spot }; this.goal.near = 1 }
  leave() { this.home(); this.goal.near = 0 }
  private next: Pose | null = null
  get target() { return this.goal.t }

  private pose(t: number): Pose {
    const side = this.board.tall ? 'tall' : 'wide'
    const i = Math.min(KEYS.length - 2, KEYS.findLastIndex((k) => k.at <= t))
    const get = (k: number) => { const q = KEYS[clamp(k, 0, KEYS.length - 1)][side]; return k >= KEYS.length - 1 ? { ...q, u: this.board.u, v: this.board.v, r: this.board.r } : q }
    const a = get(i), b = get(i + 1), p = get(i - 1), n = get(i + 2), x = (t - KEYS[i].at) / (KEYS[i + 1].at - KEYS[i].at)
    // Catmull-Rom, so the camera never stops dead at a level
    const c = (k: keyof Pose) => { const [p0, p1, p2, p3] = [p[k], a[k], b[k], n[k]], x2 = x * x, x3 = x2 * x; return 0.5 * (2 * p1 + (p2 - p0) * x + (2 * p0 - 5 * p1 + 4 * p2 - p3) * x2 + (3 * p1 - p0 - 3 * p2 + p3) * x3) }
    return { u: c('u'), v: c('v'), r: c('r'), tilt: clamp(c('tilt'), 0.02, 80), turn: c('turn') }
  }

  update(camera: THREE.PerspectiveCamera, now: number, dt: number) {
    const before = [this.t, this.turn, this.tilt, this.u, this.v, this.near, this.spot.u]
    if (this.flight) {
      const f = this.flight, x = clamp((now - f.start) / f.seconds), e = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2
      this.t = lerp(f.from, f.to, e)
      if (x >= 1) this.flight = null
    } else this.t = lerp(this.t, this.goal.t, 1 - Math.exp(-dt * 5))
    const k = 1 - Math.exp(-dt * 6)
    for (const key of ['turn', 'tilt', 'u', 'v'] as const) this[key] = lerp(this[key], this.goal[key], k)
    const slow = 1 - Math.exp(-dt * 2.6)
    this.near = lerp(this.near, this.goal.near, slow)
    if (this.next) for (const key of Object.keys(this.spot) as (keyof Pose)[]) this.spot[key] = lerp(this.spot[key], this.next[key], slow)
    this.moving = [this.t, this.turn, this.tilt, this.u, this.v, this.near, this.spot.u].some((x, i) => Math.abs(x - before[i]) > 1e-5)

    const p = this.pose(this.t), free = 1 - smooth(0.6, 0.9, this.t), near = smooth(0, 1, this.near)
    if (near > 0) for (const key of Object.keys(p) as (keyof Pose)[]) p[key] = key === 'r' ? Math.exp(lerp(Math.log(p.r), Math.log(this.spot.r * (this.board.tall ? 1.5 : 1)), near)) : lerp(p[key], this.spot[key] + (key === 'turn' && this.board.tall ? 30 : 0), near)
    const tilt = THREE.MathUtils.degToRad(clamp(p.tilt + this.tilt * free, 0.02, 84)), turn = THREE.MathUtils.degToRad(p.turn + this.turn * free)
    const u = p.u + this.u * free, v = p.v + this.v * free
    const target = new THREE.Vector3(u, 0, -v)
    const dir = new THREE.Vector3(Math.sin(tilt) * Math.sin(turn), Math.cos(tilt), Math.sin(tilt) * Math.cos(turn))
    const back = this.board.tall || near > 0 ? 1 : lerp(1, clamp(1.85 / this.aspect, 1, 1.7), smooth(0.05, 0.3, this.t) * (1 - smooth(0.7, 0.98, this.t)))
    camera.position.copy(target).addScaledVector(dir, p.r * back)
    camera.up.set(-Math.sin(turn), 0, -Math.cos(turn)).lerp(new THREE.Vector3(0, 1, 0), smooth(0.05, 0.5, tilt)).normalize()
    camera.lookAt(target)
    camera.updateMatrixWorld()
    this.altitude = camera.position.y
  }
}
