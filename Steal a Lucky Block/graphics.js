import { makeFade } from './occlusion.js'
export function createGraphics({ T, $ }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(67, 9 / 16, 0.12, 410)
  scene.fog = new T.FogExp2(0xadeaff, 0.008)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(720, 1280)
  $('#rays').after(renderer.domElement)
  scene.add(new T.HemisphereLight(0xfffaff, 0xb3caff, 2.1))
  const sun = new T.DirectionalLight(0xfff8e4, 2.1)
  sun.position.set(-5, 9, 4)
  scene.add(sun)
  const cube = new T.BoxGeometry(),
    mats = new Map(),
    rand = Math.random
  function group(parent, x = 0, y = 0, z = 0) {
    const o = new T.Group()
    parent.add(o)
    o.position.set(x, y, z)
    return o
  }
  function box(parent, c, x, y, z, w, h, d) {
    if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }))
    const o = new T.Mesh(cube, mats.get(c))
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    parent.add(o)
    return o
  }
  function ring(parent, c, r, width, y) {
    const o = new T.Mesh(
      new T.RingGeometry(r - width, r, 48),
      new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 }),
    )
    o.rotation.x = -Math.PI / 2
    o.position.y = y
    parent.add(o)
    return o
  }
  const white = 0xffffff,
    ink = 0x17203d,
    gold = 0xffbc00,
    skin = 0xffca36
  const hex = (c) => '#' + c.toString(16).padStart(6, '0')
  // Bake static pieces into shared, vertex-coloured geometry. One draw per moving part.
  const paint = new T.MeshLambertMaterial({ vertexColors: true })
  // Project a second back-facing silhouette in screen space. Shared corner
  // directions keep hard-edged cubes closed without lines across each face.
  function makeInk(width) {
    return new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { width: { value: width } },
      vertexShader: `
 attribute vec3 rim;
 uniform float width;
 varying float depth;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 if(v.z>-.12){gl_Position=projectionMatrix*v;depth=0.;return;}
 vec4 q=projectionMatrix*v;
 vec3 n=normalMatrix*rim;
 vec2 dir=n.xy+q.xy/max(q.w,.1)*n.z*.30;
 float pixels=width*clamp(34./max(1.,q.w),.24,1.);
 q.xy+=dir/max(length(dir),.52)*pixels*q.w*vec2(2./720.,2./1280.);
 q.z+=.000035*q.w;
 gl_Position=q;depth=-v.z;
 }`,
      fragmentShader: `varying float depth;
 void main(){float haze=smoothstep(45.,195.,depth);
 gl_FragColor=vec4(mix(vec3(.026,.023,.055),vec3(.68,.92,1.),haze),1.);}`,
    })
  }
  const outline = makeInk(3.0),
    thin = makeInk(2.35)
  function bake(g, style = outline) {
    const v = [],
      n = [],
      rgb = [],
      idx = [],
      rim = []
    g.updateMatrixWorld(true)
    const pos = new T.Vector3(),
      normal = new T.Matrix3(),
      inv = g.matrixWorld.clone().invert()
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return
      const geo = o.geometry,
        a = geo.attributes,
        m = inv.clone().multiply(o.matrixWorld),
        offset = v.length / 3
      normal.getNormalMatrix(m)
      const rotation = new T.Matrix4().extractRotation(m)
      for (let i = 0; i < a.position.count; i++) {
        pos.fromBufferAttribute(a.position, i).applyMatrix4(m)
        v.push(pos.x, pos.y, pos.z)
        pos.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
        n.push(pos.x, pos.y, pos.z)
        const axis = new T.Vector3().fromBufferAttribute(
          geo === cube ? a.position : a.rim || a.normal,
          i,
        )
        if (geo === cube) axis.transformDirection(rotation)
        else axis.applyNormalMatrix(normal)
        axis.normalize()
        if (!a.rim && Math.max(o.scale.x, o.scale.y, o.scale.z) < 0.43) axis.multiplyScalar(0.01)

        rim.push(axis.x, axis.y, axis.z)
        const c = o.material.color
        if (a.color) rgb.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i))
        else rgb.push(c.r, c.g, c.b)
      }
      if (geo.index) for (const i of geo.index.array) idx.push(i + offset)
      else for (let i = 0; i < a.position.count; i++) idx.push(offset + i)
    })
    const geo = new T.BufferGeometry()
    for (const [k, list] of [
      ['position', v],
      ['normal', n],
      ['color', rgb],
    ])
      geo.setAttribute(k, new T.Float32BufferAttribute(list, 3))
    geo.setAttribute('rim', new T.Float32BufferAttribute(rim, 3))
    geo.setIndex(idx)
    g.clear()
    g.add(new T.Mesh(geo, paint))
    if (style) {
      const line = new T.Mesh(geo, style)
      line.renderOrder = 2
      g.add(line)
    }
    return g
  }
  const ball = new T.SphereGeometry(1, 14, 10),
    tube = new T.CylinderGeometry(1, 1, 1, 16),
    cone = new T.ConeGeometry(1, 1, 12),
    hoop = new T.TorusGeometry(0.78, 0.28, 9, 24)
  function shade(size) {
    const o = ring(scene, 0x182444, size, size, 0.19)
    o.material.opacity = 0.23
    return o
  }

  function surface(parent, c, x, y, z, w, d, unit, wall = false, tiles = false) {
    const a = document.createElement('canvas')
    a.width = a.height = 128
    const ctx = a.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 128, 128)
    if (tiles) {
      ctx.fillStyle = '#ccc'
      ctx.fillRect(0, 0, 128, 4)
      ctx.fillRect(0, 0, 4, 128)
      ctx.fillStyle = '#ffffff33'
      ctx.fillRect(4, 4, 120, 4)
    }
    const n = tiles ? 4 : 1
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const u = 128 / n,
          x = i * u + u * 0.28,
          y = j * u + u * 0.28
        ctx.fillStyle = tiles ? '#f4f4f4' : '#c3c3c3'
        ctx.fillRect(x, y + u * 0.055, u * 0.44, u * 0.44)
        ctx.fillStyle = tiles ? '#fafafa' : '#ededed'
        ctx.fillRect(x, y, u * 0.44, u * 0.44)
        ctx.fillStyle = 'white'
        ctx.fillRect(x, y, u * 0.44, u * 0.055)
      }
    const map = new T.CanvasTexture(a)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(w / unit, d / unit)
    map.anisotropy = 4
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial({ color: c, map }))
    m.position.set(x, y, z)
    if (!wall) m.rotation.x = -Math.PI / 2
    parent.add(m)
  }

  return {
    fade: makeFade(T),
    scene,
    camera,
    renderer,
    sun,
    cube,
    mats,
    rand,
    group,
    box,
    ring,
    white,
    ink,
    gold,
    hex,
    bake,
    thin,
    ball,
    tube,
    cone,
    hoop,
    shade,
    surface,
  }
}
