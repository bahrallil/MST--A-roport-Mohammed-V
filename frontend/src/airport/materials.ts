import * as THREE from 'three'

/** Shared by every material, so one number turns the whole scene into the drawing board of the graph. */
export const uniforms = {
  /** 0 = real-world colours, 1 = everything has the background colour of the graph. */
  uFade: { value: 0 },
  /** Written after tone mapping, so it holds display values and not linear light. */
  uBoard: { value: new THREE.Color().setStyle('#081120', THREE.LinearSRGBColorSpace) },
  uLights: { value: 1 },
  uTime: { value: 0 },
}

const COMMON = /* glsl */ `
  uniform float uFade; uniform vec3 uBoard; uniform float uLights; uniform float uTime;
  varying vec3 vInfo; varying vec3 vSpot;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  // pulse of width w (0..1) repeating every unit, blurred to its average when it gets smaller than a pixel
  float band(float x, float lo, float hi) { float f = fract(x), d = fwidth(x);
    float s = smoothstep(lo - d, lo + d, f) * (1. - smoothstep(hi - d, hi + d, f)); return mix(s, hi - lo, smoothstep(.25, .8, d)); }
`

/** Surface patterns, selected per vertex by the third component of aInfo (see KIND in mesher.ts). */
const PATTERNS = /* glsl */ `
  float kind = floor(vInfo.z + .5), along = vInfo.x, up = vInfo.y, glow = 0., gloss = 0.; vec3 glowColour = vec3(1., .74, .42);
  if (kind == 1.) {                                   // rows of windows
    vec2 g = vec2(along / 3.4, (up - .5) / 3.3); float far = smoothstep(.3, .9, max(fwidth(g.x), fwidth(g.y)));
    float w = band(g.x, .2, .8) * band(g.y, .3, .8) * step(.5, up);
    float on = step(.62, hash(floor(g) + floor(vSpot.xz * .013)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .075, .11), w); glow = w * mix(on, .38, far) * .85; gloss = w;
  } else if (kind == 2.) {                            // curtain wall, lit from inside
    float m = 1. - band(along / 4.2 + .04, .0, .08); float s = 1. - band(up / 4.3, .0, .1);
    diffuseColor.rgb = mix(vec3(.42, .45, .48), vec3(.045, .075, .115), m * s);
    glow = m * s * (.34 + .3 * noise(vec2(along * .045, up * .3 + 7.))); gloss = m * s;
  } else if (kind == 3.) {                            // hangar doors
    float r = band(along / 9., .02, .97) * step(.0, 16. - up); diffuseColor.rgb *= mix(.62, 1., r) * (.93 + .07 * band(along / 1.5, .1, .9));
  } else if (kind == 4.) {                            // white fins in front of recessed glass
    float f = band(along / 3.6, .0, .46), top_ = step(9.6, up), low = 1. - step(3.6, up);
    vec3 glass = vec3(.05, .08, .12); vec3 wall = diffuseColor.rgb;
    diffuseColor.rgb = mix(mix(glass, wall, f), wall, top_); diffuseColor.rgb = mix(diffuseColor.rgb, wall * .62, low);
    glow = (1. - f) * (1. - top_) * (1. - low) * .42; gloss = (1. - f) * (1. - top_);
  } else if (kind == 5.) {                            // lamps and light strips
    glow = 1.6; glowColour = diffuseColor.rgb;
  } else if (kind == 6.) {                            // ribbed cladding
    diffuseColor.rgb *= .86 + .14 * band(along / 1.2, .1, .75);
  } else if (kind == 7.) {                            // concrete slabs
    vec2 g = vSpot.xz / 11.; float j = max(1. - band(g.x + .03, .0, .97), 1. - band(g.y + .03, .0, .97));
    float n = noise(vSpot.xz * .02) * .6 + noise(vSpot.xz * .11) * .4;
    diffuseColor.rgb *= (.82 + .3 * n) * (1. - .1 * hash(floor(g))) * (1. - .22 * j);
    diffuseColor.rgb *= 1. - .22 * smoothstep(.62, .85, noise(vSpot.xz * .045 + 9.));
  } else if (kind == 8.) {                            // asphalt
    diffuseColor.rgb *= .84 + .2 * noise(vSpot.xz * .03) + .12 * noise(vSpot.xz * .23);
  } else if (kind == 9.) {                            // runway: rubber marks where aircraft touch down
    float d = min(vSpot.x + 1951., 1764. - vSpot.x), c = abs(vSpot.z - (vSpot.z < 400. ? 205.5 : 586.));
    float rub = smoothstep(120., 330., d) * (1. - smoothstep(650., 1150., d)) * (1. - smoothstep(3., 13., c));
    diffuseColor.rgb *= (.86 + .2 * noise(vSpot.xz * vec2(.008, .09)) + .08 * noise(vSpot.xz * .3)) * (1. - .52 * rub * (.6 + .4 * noise(vSpot.xz * vec2(.012, .7))));
  } else if (kind == 10.) {                           // open ground: adds close-up detail to the aerial texture
    float n = noise(vSpot.xz * .018) * .45 + noise(vSpot.xz * .085) * .33 + noise(vSpot.xz * .4) * .22;
    diffuseColor.rgb *= .72 + .56 * n;
  }
`

export function surface(params: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...params })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aInfo; varying vec3 vInfo; varying vec3 vSpot;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vInfo = aInfo;
        #ifdef USE_INSTANCING
          vSpot = (instanceMatrix * vec4(position, 1.)).xyz;
        #else
          vSpot = position;
        #endif`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${PATTERNS}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .12, gloss);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += glow * glowColour * uLights;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, uBoard, uFade);')
  }
  return m
}

/** Evening sky. The sun is behind the viewer, so the horizon ahead is pale rose under blue. */
export function skyMaterial(sun: THREE.Vector3) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...uniforms, uSun: { value: sun.clone().normalize() } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform vec3 uSun, uBoard; uniform float uFade;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec3 d = normalize(vDir); float h = max(d.y, 0.);
        float toSun = dot(normalize(d.xz), normalize(uSun.xz)) * .5 + .5;
        vec3 low = mix(vec3(.78, .67, .67), vec3(1., .72, .46), pow(toSun, 3.));
        vec3 mid = mix(vec3(.46, .55, .70), vec3(.72, .64, .62), pow(toSun, 4.));
        vec3 c = mix(low, mid, smoothstep(0., .13, h)); c = mix(c, vec3(.22, .34, .53), smoothstep(.09, .36, h)); c = mix(c, vec3(.07, .13, .26), smoothstep(.3, .95, h));
        vec2 q = d.xz / (h + .09); float cl = noise(q * 1.1) * .55 + noise(q * 2.7 + 3.) * .3 + noise(q * 6.) * .15;
        c = mix(c, mix(vec3(.93, .72, .66), vec3(.62, .62, .72), smoothstep(.05, .4, h)), smoothstep(.52, .8, cl) * smoothstep(.015, .12, h) * (1. - smoothstep(.45, .8, h)) * .5);
        c += vec3(1., .55, .25) * pow(max(dot(d, uSun), 0.), 60.) * .6;
        gl_FragColor = vec4(mix(c, uBoard, uFade), 1.);
      }`,
  })
}

/** Small glowing points: runway, taxiway and street lights. */
export function lampMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uniforms, uScale: { value: 900 } },
    vertexShader: /* glsl */ `
      attribute vec3 color; attribute float size; varying vec3 vColour; varying float vDim; uniform float uScale, uTime;
      void main() {
        vColour = color; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p;
        float s = abs(size) * uScale / -p.z; vDim = min(1., s / 2.2);
        if (size < 0.) vDim *= step(.82, fract(uTime * .55 + position.x * .01));      // beacons blink
        gl_PointSize = clamp(s, 2.2, 46.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColour; varying float vDim; uniform float uFade, uLights;
      void main() { float r = length(gl_PointCoord - .5) * 2.; float a = exp(-r * r * 5.) * 1.15 + exp(-r * r * 40.) * .9; gl_FragColor = vec4(vColour * a * vDim * uLights * (1. - uFade), 1.); }`,
  })
}
