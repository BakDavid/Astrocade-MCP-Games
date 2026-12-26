import { trails } from './fashion.js'

// The shop and the world use the same two streamed triangle strips.
// One draw call per pair. All vertices and motion history are reused.
const N = 39
export function ribbon(T, parent) {
  const geo = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(N * 12), 3)
  const uv = [],
    idx = []
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < N; i++) {
      const a = 2 * (side * N + i)
      uv.push(0, i / (N - 1), 1, i / (N - 1))
      if (i < N - 1) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  geo.setAttribute('position', positions)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const uniforms = {
    first: { value: new T.Color() },
    last: { value: new T.Color() },
    clock: { value: 0 },
    style: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform vec3 first,last;uniform float clock,style;
    void main(){
      float t=v.y,x=abs(v.x*2.-1.);
      float stripe=sin(t*19.-clock*7.);
      float pulse=pow(max(0.,stripe),6.);
      float core=1.-smoothstep(.06,.22,x);
      float body=1.-smoothstep(.34,.52,x);
      vec3 c=mix(first,last,smoothstep(.04,.94,t+.18*stripe));
      if(style==1.)c=mix(first,last,smoothstep(.21,.32,x));
      if(style==2.)c=mix(last,first,smoothstep(0.,.67,t+.15*stripe));
      if(style==3.)c=mix(first,last,.5+.48*stripe);
      if(style==4.)body+=.25*sin(x*22.-t*5.);
      if(style==5.)core+=.5*pulse;
      c=mix(c,vec3(1.),min(.95,core*.78+pulse*.26));
      float a=(.26*(1.-x)+.69*body+.32*core)*(1.-smoothstep(.18,1.,t));
      gl_FragColor=vec4(c,clamp(a,0.,1.));
      #include <colorspace_fragment>
    }`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  parent.add(mesh)
  let last = -1
  function begin(id, time) {
    mesh.visible = true
    if (id !== last) {
      uniforms.first.value.setHex(trails[id][2])
      uniforms.last.value.setHex(trails[id][3])
      uniforms.style.value = last = id
    }
    uniforms.clock.value = time
    positions.needsUpdate = true
  }
  function pair(i, side, x, y, z, dx, dy, dz) {
    const j = 2 * (i + (side > 0 ? N : 0))
    positions.setXYZ(j, x - dx, y - dy, z - dz)
    positions.setXYZ(j + 1, x + dx, y + dy, z + dz)
  }
  function preview(id, time) {
    if (id == null) {
      mesh.visible = false
      return
    }
    begin(id, time)
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1)
      for (const s of [-1, 1]) {
        const a = t * 3.65 + time * 0.25
        const x = s * (43 + 134 * Math.sin(t * 2.7) + 10 * Math.sin(2 * a))
        const y = -95 + 312 * t - 29 * Math.sin(t * 5) + 14 * Math.cos(a + s)
        const w = 30 * (1 - t * 0.85)
        pair(i, s, x, y, -115, w, -s * w * Math.cos(2.7 * t), 0)
      }
    }
  }
  const history = Array.from({ length: N }, () => new T.Vector3())
  let prevTime = -1,
    previousId = -1,
    tick = 0
  const from = new T.Vector3(),
    to = new T.Vector3()
  function move(p, yaw, id, fast, time, dt) {
    const head = history[0]
    const x = p.x,
      y = p.y + 0.74,
      z = p.z
    if (
      Math.hypot(x - head.x, y - head.y, z - head.z) > 6 ||
      time - prevTime > 0.25 ||
      id !== previousId
    ) {
      for (const h of history) h.set(x, y, z)
      tick = time
    }
    from.copy(head)
    to.set(x, y, z)
    // Resample by elapsed time, preserving length even on slower phones.
    while (tick + 1 / 60 <= time) {
      tick += 1 / 60
      for (let j = N - 1; j > 1; j--) history[j].copy(history[j - 1])
      history[1].lerpVectors(
        from,
        to,
        Math.min(1, (tick - prevTime) / Math.max(0.0001, time - prevTime)),
      )
    }
    head.copy(to)
    previousId = id
    prevTime = time
    if (head.distanceToSquared(history[N - 1]) < 0.025) {
      mesh.visible = false
      return
    }
    begin(id, time)
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1),
        h = history[i],
        b = history[Math.min(i + 1, N - 1)],
        a = history[Math.max(0, i - 1)]
      const angle = Math.hypot(a.x - b.x, a.z - b.z) > 0.002 ? Math.atan2(a.x - b.x, a.z - b.z) : yaw
      const rx = Math.cos(angle),
        rz = -Math.sin(angle)
      const wave = Math.sin(t * 8 - time * 6)
      const w = (fast ? 0.53 : 0.42) * (1 - t * t * 0.85)
      for (const s of [-1, 1]) {
        const d = s * (0.44 + t * (fast ? 0.91 : 0.64) + (id === 3 || id === 4 ? 0.26 * wave * t : 0))
        const lift = id === 2 ? 0.8 * t : id === 3 ? s * wave * t * 0.47 : id === 4 ? 0.28 * t * wave : 0
        pair(
          i,
          s,
          h.x + rx * d,
          h.y + lift + 0.11 * wave * t,
          h.z + rz * d,
          rx * w,
          w * 0.56 * s,
          rz * w,
        )
      }
    }
  }
  return { move, preview }
}
