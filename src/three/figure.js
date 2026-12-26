import * as T from 'three'
import url from './kha.bin?url'
import { texture } from './shapes'

// The logo printed small on the left of the chest: its middle and width, seen from the front.
const PRINT = { x: 0.255, y: 0.62, width: 0.48 }
const FONT = '700 200px "Space Mono"'
const logo = () =>
  texture(1024, 256, (c, w, h) => {
    c.font = FONT
    c.letterSpacing = '-16px'
    c.textBaseline = 'middle'
    const parts = [['<KHA', '#ffffff'], ['/', '#5fb0ff'], ['>', '#ffffff']],
      long = parts.reduce((sum, [text]) => sum + c.measureText(text).width, -16)
    let x = (w - long) / 2
    for (const [text, colour] of parts) {
      c.fillStyle = colour
      c.fillText(text, x, h / 2)
      x += c.measureText(text).width
    }
  })

// The sculpted parts of the character, made by scripts/character/build.mjs.
export async function loadFigure() {
  // The logo is drawn once, so its letters have to be there.
  const [response] = await Promise.all([fetch(url), document.fonts?.load(FONT, '<KHA/>').catch(() => {})])
  if (!response.ok) throw new Error('Character: ' + response.status)
  const buffer = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const size = new DataView(buffer).getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)))
  const shapes = {}
  for (const [name, part] of Object.entries(header.parts)) {
    let at = 4 + size + part.at
    const read = (Type, count) => {
      const array = new Type(buffer, at, count)
      at += Math.ceil(array.byteLength / 4) * 4
      return array
    }
    // Values are stored as steps from the one before, x first, then y, then z.
    const channels = (Type, scale) => {
      const steps = read(Type, part.vertices * 3),
        value = new Type(1),
        out = new Float32Array(steps.length)
      for (let k = 0; k < 3; k++) {
        value[0] = 0
        for (let i = 0; i < part.vertices; i++) {
          value[0] += steps[k * part.vertices + i]
          out[i * 3 + k] = value[0] * scale
        }
      }
      return new T.BufferAttribute(out, 3)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', channels(Int16Array, part.reach / 32767))
    geo.setAttribute('normal', channels(Int8Array, 1 / 127))
    if (part.color) geo.setAttribute('color', channels(Uint8Array, 1 / 255))
    const index = read(Uint16Array, part.indices).slice()
    for (let i = 1; i < index.length; i++) index[i] += index[i - 1]
    geo.setIndex(new T.BufferAttribute(index, 1))
    shapes[name] = geo
  }
  return { shapes, marks: header.marks }
}

// One look for the whole character: soft plastic,
// and the hologram that replaces everything below the scanner.
export function makeLook() {
  const level = { value: -1 },
    clock = { value: 0 }
  // The forearms, as [elbow, palm] capsules, darken what they touch.
  const elbows = [new T.Vector3(), new T.Vector3()],
    palms = [new T.Vector3(), new T.Vector3()],
    girth = { value: 0.11 }
  const make = (color, { soft = 0, light = 1, near = [], print, glow, ...options } = {}) => {
    const mat = new T.MeshPhongMaterial({ color, shininess: 12, specular: 0x0d0c0b, ...options })
    mat.color.multiplyScalar(light)
    mat.defines = { NEAR: near.length }
    if (print) mat.defines.PRINT = 1
    if (glow) mat.defines.GLOW = glow // stands out in the hologram
    const from = { value: near.map((i) => elbows[i]) },
      to = { value: near.map((i) => palms[i]) }
    mat.onBeforeCompile = (shader) => {
      if (near.length) Object.assign(shader.uniforms, { from, to, girth })
      Object.assign(shader.uniforms, { scan: level, clock, soft: { value: new T.Color(soft) } })
      if (print) shader.uniforms.print = { value: print }
      shader.vertexShader =
        'varying vec3 vWorld;\n#ifdef PRINT\nvarying vec3 vChest;\n#endif\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vWorld = (modelMatrix * vec4(transformed, 1.)).xyz;
          #ifdef PRINT
          vChest = position;
          #endif`,
        )
      shader.fragmentShader =
        `varying vec3 vWorld; uniform float scan, clock; uniform vec3 soft;
        #ifdef PRINT
        varying vec3 vChest; uniform sampler2D print;
        #endif
        #if NEAR > 0
        uniform vec3 from[NEAR], to[NEAR]; uniform float girth;
        float open(vec3 p, vec3 n, vec3 a, vec3 b) {
          a = (viewMatrix * vec4(a, 1.)).xyz;
          b = (viewMatrix * vec4(b, 1.)).xyz - a;
          p -= a;
          vec3 d = p - b * clamp(dot(p, b) / dot(b, b), 0., 1.);
          float l = max(length(d), girth * .8);
          return clamp(1. - max(0., -dot(d, n)) * girth * girth / (l * l * l), 0., 1.);
        }
        #endif
        ` +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
          float ink = 0.;
          #ifdef GLOW
          ink = float(GLOW);
          #endif
          #ifdef PRINT
          vec4 dye = texture2D(print, (vChest.xy - vec2(${PRINT.x.toFixed(3)}, ${PRINT.y.toFixed(3)})) * vec2(1., 4.) / ${PRINT.width.toFixed(3)} + .5);
          ink = dye.a * step(0., vChest.z);
          diffuseColor.rgb = mix(diffuseColor.rgb, dye.rgb * .92, ink);
          #endif`,
          )
          .replace(
            '#include <opaque_fragment>',
            `float d = scan - vWorld.y;
          float edge = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition)));
          outgoingLight += soft * edge * edge;
          #if NEAR > 0
          float lit = 1.;
          for (int i = 0; i < NEAR; i++) lit *= open(-vViewPosition, normal, from[i], to[i]);
          outgoingLight *= pow(vec3(max(lit, .04)), vec3(.8, 1.45, 1.7));
          #endif
          if (d > 0.) {
            float wave = pow(.5 + .5 * cos(vWorld.y * 150. - clock * 3.), 5.);
            outgoingLight = vec3(.004, .035, .12)
              + vec3(.2, .78, 1.25) * (edge * edge * 1.64 + wave * .16 + .025 * sin(9. * vWorld.y - clock))
              + ink * vec3(.3, .75, 1.);
          }
          outgoingLight += vec3(.75, 1.25, 1.6) * 1.4 * exp(-abs(d) * 43.);
          #include <opaque_fragment>`,
          )
    }
    return mat
  }
  return {
    make,
    level,
    clock,
    elbows,
    palms,
    girth,
    arms: [1, 0].map((other) =>
      make('#ffffff', { vertexColors: true, soft: 0x2a130b, light: 1.08, near: [other] }),
    ),
    face: make('#ffffff', { vertexColors: true, soft: 0x2a130b, light: 1.08 }),
    skin: make('#ffd9bb', { soft: 0x2a130b, light: 1.08, side: T.DoubleSide }),
    hair: make('#86503b', { soft: 0x22120c }),
    brow: make('#643828'),
    shirt: make('#3a3d45', { soft: 0x16181e, near: [0, 1] }),
    tee: make('#3a3d45', { soft: 0x16181e, near: [0, 1], print: logo() }),
    pants: make('#2d2a31', { soft: 0x141217 }),
    shoe: make('#373240', { soft: 0x17141c }),
    mouth: make('#5f2a2a'),
    white: make('#ffffff', { side: T.DoubleSide }),
    iris: make('#451a21', { side: T.DoubleSide, shininess: 60, specular: 0x333333 }),
    frame: make('#232327', { shininess: 70, specular: 0x666666 }),
    lens: make('#ffffff', { transparent: true, opacity: 0.06, depthWrite: false, side: T.DoubleSide }),
  }
}
