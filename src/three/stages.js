import * as T from 'three'
import { group, box, pill, shade, mesh, oval } from './shapes'

export function makeLab(scene) {
  const lab = group(scene)
  const light = new T.MeshBasicMaterial({ color: '#a6e6ff' })
  shade(lab, 0, -0.45, 0, 4, 3, 0.89, 0x020c26)
  pill(lab, '#0b2f74', 0, -0.239, 0, 1.056, 1.12, 0.388, 64)
  for (let i = 0; i < 3; i++)
    pill(
      lab,
      i ? '#1b5fd6' : '#3f92ff',
      0,
      -0.106 - i * 0.117,
      0,
      1.095 + i * 0.017,
      1.099 + i * 0.017,
      0.042,
      64,
    )
  pill(lab, '#2370e6', 0, -0.055, 0, 1.031, 1.036, 0.058, 64)
  const ring = mesh(lab, new T.TorusGeometry(0.972, 0.023, 12, 80), light, 0, -0.012, 0)
  ring.rotation.x = Math.PI / 2
  shade(lab, 0, 0.003, 0, 2, 2, 0.68, 0x66ccff)
  const beam = mesh(
    lab,
    new T.CylinderGeometry(1.63, 0.98, 4.62, 48, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec2 tex; void main(){tex=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 tex; void main(){float a=pow(1.-tex.y,3.)*(.13+pow(sin(tex.x*120.),8.)*.14);gl_FragColor=vec4(.3,.68,1.,a);}`,
    }),
    0,
    2.31,
    0,
  )
  const clock = { value: 0 }
  // Rings of light circle him, each with something in orbit.
  const orbits = [[1.72, 0.2, 0.1, 0.5], [2.02, -0.16, -0.12, -0.34], [2.3, 0.1, 0.22, 0.22]].map(([r, tx, tz, speed], i) => {
    const tilt = group(lab, 0, 1.55 + i * 0.75, 0)
    tilt.rotation.set(tx, 0, tz)
    const spin = group(tilt)
    const thin = new T.MeshBasicMaterial({ color: '#86dcff', transparent: true, opacity: 0.42, depthWrite: false })
    // An open ring, so that its turning shows
    for (const [from, long] of [[0, 2.3], [2.6, 0.5], [3.4, 2.5]]) {
      const arc = mesh(spin, new T.TorusGeometry(r, 0.011, 6, 60, long), thin)
      arc.rotation.set(Math.PI / 2, 0, from)
    }
    for (const a of [0.4, 3.3]) oval(spin, light, r * Math.cos(a), 0, r * Math.sin(a), 0.045, 0.045, 0.045)
    return { spin, speed }
  })
  // A city of data stands around the stage and rises and falls like an equaliser.
  const towers = []
  for (let i = -15; i <= 15; i++)
    for (let j = -11; j <= 1; j++) {
      const x = i * 0.72,
        z = j * 0.72,
        r = Math.hypot(x, z),
        chance = Math.abs(Math.sin(i * 12.99 + j * 78.23) * 43758.5) % 1
      if (r > 3.7 && Math.abs(x) > 2.5 - z * 0.12 && chance > 0.36) towers.push([x, z, 0.25 + chance * 1.5 * Math.min(1, (r - 3) / 4), chance * 6.28])
    }
  const block = new T.BoxGeometry(0.46, 1, 0.46).translate(0, 0.5, 0)
  const city = new T.InstancedMesh(
    block,
    new T.ShaderMaterial({
      transparent: true,
      uniforms: { clock },
      vertexShader: `varying vec3 at; varying vec2 tex; varying float far, up; uniform float clock; void main(){
        vec4 base=instanceMatrix*vec4(0.,0.,0.,1.);
        vec4 p=instanceMatrix*vec4(position,1.);
        float wave=.5+.5*sin(clock*1.1-length(base.xz)*.9+base.x*.7);
        p.y*=.55+.65*wave;
        at=position; tex=uv; up=step(.5,normal.y); far=length(base.xz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xyz,1.);}`,
      fragmentShader: `varying vec3 at; varying vec2 tex; varying float far, up; void main(){
        float rim=1.-smoothstep(.0,.07,min(min(tex.x,1.-tex.x),1.-tex.y));
        vec3 c=mix(vec3(.02,.12,.42),vec3(.07,.36,.95),pow(at.y,1.6));
        c=mix(c,vec3(.32,.72,1.),up*.8);
        c+=rim*vec3(.25,.55,.7)*(.25+at.y*.75);
        gl_FragColor=vec4(c,(1.-smoothstep(4.5,10.5,far))*.92);}`,
    }),
    towers.length,
  )
  const put = new T.Matrix4()
  towers.forEach(([x, z, tall], i) => city.setMatrixAt(i, put.makeScale(1, tall, 1).setPosition(x, 0, z)))
  city.frustumCulled = false
  lab.add(city)
  city.position.y = -0.459
  const floor = mesh(
    lab,
    new T.PlaneGeometry(24, 24),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock },
      vertexShader: `varying vec2 uv1p; void main(){uv1p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 uv1p; uniform float clock; void main(){
       vec2 f=abs(fract(uv1p*.94+.5)-.5);
       float edge=min(f.x,f.y);
       float a=1.-smoothstep(.0,.017,edge);
       a=.19*a+.68*(1.-smoothstep(.014,.028,length(f)));
       // Pulses run outwards from the stage along the grid.
       float r=length(uv1p), run=fract(r*.16-clock*.22);
       a=a*(1.+2.6*pow(run,14.))+.1*pow(run,22.);
       gl_FragColor=vec4(.5,.8,1.,min(a,1.)*(1.-smoothstep(.8,8.5,r)));
    }`,
    }),
    0,
    -0.459,
    0,
  )
  floor.rotation.x = -Math.PI / 2
  const scanner = group(lab)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      box(scanner, light, i * 0.962, 0, j * 0.475, 0.173, 0.012, 0.036)
      box(scanner, light, i * 1.03, 0, j * 0.38, 0.036, 0.012, 0.23)
    }
  const particles = new Float32Array(210 * 3)
  for (let i = 0; i < particles.length; i += 3) {
    particles[i] = Math.sin(i * 87) * 7
    particles[i + 1] = Math.cos(i * 8.78) * 3.9 + 2
    particles[i + 2] = Math.sin(i * 67.93) * 3 - 2
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(particles, 3))
  const dust = new T.Points(
    geo,
    new T.PointsMaterial({ color: 0xb9e8ff, transparent: true, opacity: 0.32, size: 0.037 }),
  )
  lab.add(dust)
  return {
    lab,
    update(t, scan) {
      clock.value = t
      orbits.forEach(({ spin, speed }) => (spin.rotation.y = t * speed))
      dust.rotation.y = t * 0.055
      dust.position.y = 0.11 * Math.sin(t)
      beam.rotation.y = t * 0.026
      scanner.visible = scan > 0 && scan < 4.588
      scanner.position.y = scan
    },
  }
}

export function mailRoom(scene) {
  const mail = group(scene)
  const light = new T.MeshBasicMaterial({ color: '#5fa4ff' })
  shade(mail, 0, 0, 0, 2.8, 1.56, 0.33, 0x2a4f8f)
  for (const [r, w] of [[1.25, 0.02], [1.5, 0.008]]) {
    const ring = mesh(mail, new T.TorusGeometry(r, w, 8, 90), light, 0, 0.012, 0)
    ring.rotation.x = Math.PI / 2
  }
  for (const [x, z, s, y, a] of [
    [2.93, -1.11, 1.75, 0, 0.04],
    [2.76, -1.15, 1.426, 1.024, -0.123],
    [1.53, -0.671, 1.016, 0, 0.087],
    [3.849, 1.22, 1.76, 0, -0.218],
    [2.542, 1.217, 0.85, 0, 0.181],
  ]) {
    const parcel = group(mail, x, y, z)
    parcel.rotation.y = a
    parcel.scale.setScalar(s)
    shade(parcel, 0, 0.003, 0, 1.976, 1.22, 0.38, 0x2a4f8f)
    box(parcel, '#3f86f5', 0, 0.293, 0, 1, 0.582, 0.828, 0.016)
    box(parcel, '#cfe4ff', 0, 0.589, 0, 0.156, 0.009, 0.825)
    box(parcel, '#cfe4ff', 0, 0.488, 0.414, 0.156, 0.192, 0.006)
    box(parcel, '#dcecff', 0.318, 0.424, 0.418, 0.234, 0.164, 0.01)
    for (let i = 0; i < 3; i++)
      box(parcel, '#2f7dff', 0.3, 0.46 - i * 0.04, 0.424, 0.14 - 0.021 * i, 0.014, 0.004)
  }
  // Messages on their way up
  const letters = []
  for (const [x, z, a] of [
    [-1.797, 1.24, 0.532],
    [-0.922, 0.821, -0.412],
    [1.544, 0.262, 0.21],
    [1.212, 0.362, -0.36],
    [3.617, 1.276, 0.23],
  ]) {
    const letter = group(mail, x, x > 3 ? 1.045 : 0.024, z)
    letter.rotation.y = a
    letters.push(letter)
    box(letter, '#fffdfa', 0, 0, 0, 0.663, 0.017, 0.39)
    const tri = new T.Shape()
    tri.moveTo(-0.33, 0.19)
    tri.lineTo(0.33, 0.19)
    tri.lineTo(0, -0.044)
    const flap = mesh(
      letter,
      new T.ShapeGeometry(tri),
      new T.MeshBasicMaterial({ side: T.DoubleSide, color: '#e2e4e8' }),
      0,
      0.013,
      0,
    )
    flap.rotation.x = -1.57
  }
  return {
    mail,
    update(t) {
      letters.forEach((letter, i) => {
        letter.position.y = [1.35, 0.5, 2.95, 0.34, 3.7][i] + 0.12 * Math.sin(t * 0.9 + i * 1.7)
        letter.rotation.x = 1.05 + 0.12 * Math.sin(t * 0.7 + i)
        letter.rotation.z = 0.14 * Math.sin(t * 0.6 + i * 2.2)
      })
    },
  }
}
