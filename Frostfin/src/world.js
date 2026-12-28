import { Batch, person as makePerson, creature, dish as meal, netFrame } from './toon.js';
import { species, dishes, quota } from './expedition.js';
import { surfaces } from './surface.js';
// Instanced low-poly models. Coordinates are X, height, Z in harbor units.
export function harbor3D(canvas) {
  const T = window.THREE,
    { sin, cos, PI, min, max, abs } = Math;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 65, 3800);
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(min(1.7, devicePixelRatio));
  const sun = new T.DirectionalLight(0xffedcd, 2.25);
  sun.position.set(-180, 760, 530);
  sun.target.position.set(195, 0, 350);
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xbdc9ff, 1.98));
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -470,
    right: 470,
    bottom: -490,
    top: 490,
    near: 1,
    far: 1700,
  });
  sun.shadow.normalBias = 0.65;
  sun.shadow.bias = -0.00025;
  const mats = [],
    batches = [],
    obj = new T.Object3D(),
    col = new T.Color(),
    origin = new T.Matrix4(),
    local = new T.Object3D();
  const visible = new T.Frustum(),
    vp = new T.Matrix4(),
    bound = new T.Sphere();
  function batch(geo, n, kind = 'solid') {
    let mat =
      kind === 'solid'
        ? new T.MeshStandardMaterial({ roughness: 0.79, metalness: 0.015 })
        : new T.MeshBasicMaterial(
            kind === 'shadow' ? { transparent: true, opacity: 0.18, depthWrite: false } : {},
          );
    let mesh = new T.InstancedMesh(geo, mat, n);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = kind === 'solid';
    mesh.count = 0;
    scene.add(mesh);
    batches.push(mesh);
    let overflow;
    return (x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.set(rx, ry, rz, 'YXZ');
      obj.updateMatrix();
      obj.matrix.premultiply(origin);
      bound.center.setFromMatrixPosition(obj.matrix);
      bound.radius = obj.matrix.getMaxScaleOnAxis() * 0.9 + 85;
      if (!visible.intersectsSphere(bound)) return;
      if (mesh.count >= n) {
        overflow ??= batch(geo.clone(), n, kind);
        return overflow(x, y, z, w, h, d, color, rx, ry, rz);
      }
      const i = mesh.count++;
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, col.set(color));
    };
  }
  const box = batch(new T.BoxGeometry(), 3800),
    ball = batch(new T.SphereGeometry(0.5, 12, 8), 2400),
    cyl = batch(new T.CylinderGeometry(0.5, 0.5, 1, 14), 2300),
    cone = batch(new T.ConeGeometry(0.5, 1, 9), 1550),
    light = batch(new T.SphereGeometry(0.5, 9, 6), 820, 'lit'),
    shadow = batch(new T.CylinderGeometry(0.5, 0.5, 1, 16), 640, 'shadow'),
    ring = batch(new T.TorusGeometry(0.48, 0.023, 6, 36), 120, 'lit');
  const stack = Array.from({ length: 6 }, () => new T.Matrix4());
  let depth = 0;
  function group(x, y, z, angle, k, fn, tilt = 0) {
    stack[depth++].copy(origin);
    local.position.set(x, y, z);
    local.rotation.set(0, angle, tilt, 'YXZ');
    local.scale.setScalar(k);
    local.updateMatrix();
    origin.multiply(local.matrix);
    fn();
    origin.copy(stack[--depth]);
  }
  const navy = 0x203451,
    snow = 0xf5fcff,
    lemon = 0xffc124,
    red = 0xe74726,
    wood = 0x985032,
    boots = 0x332c42;
  const coats = [0x1477d7, 0xf6a027, 0x8547c9, 0x22a493, 0xd64660];
  let base = 0,
    baseZ = 0,
    stars = 0,
    W,
    H,
    ox = 190,
    oz = 360,
    t = 0,
    id = 0,
    color = red,
    angle = 0.735;
  function resize(w, h) {
    W = w;
    H = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function project(x, y, z) {
    let v = new T.Vector3(x + base, y, z + baseZ).project(camera);
    return [(1 + v.x) * 200, 380 - (v.y * H) / 2];
  }
  function unproject(x, y) {
    let v = new T.Vector3(x / 200 - 1, ((380 - y) * 2) / H, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    v.multiplyScalar(-camera.position.y / v.y).add(camera.position);
    return [v.x - base, v.z - baseZ];
  }
  function post(x, z, h = 33) {
    cyl(x, h / 2 - 9, z, 17, h + 20, 17, wood);
    cyl(x, h - 6, z, 18, 4, 18, 0x773f31);
    cyl(x, h, z, 17, 3, 17, 0xf1ad64);
    ball(x, h + 2, z, 19, 6, 19, snow);
  }
  function pine(x, z, k) {
    group(x, 0, z, 0, k, () => {
      cyl(0, 14, 0, 12, 30, 12, wood);
      if (id === 1 || id === 3) {
        const leaves = id === 1 ? [0x126650, 0x24af72, 0x94d76a] : [0xad4474, 0xf6819c, 0xffc7ba];
        cyl(0, 28, 0, 11, 54, 11, wood);
        for (let j = 0; j < 3; j++)
          ball(
            11 * cos(j * 2.7),
            54 + j * 14,
            10 * sin(j * 2.7),
            75 - j * 10,
            54,
            68 - j * 8,
            leaves[j],
          );
        return;
      }
      if (id === 4) {
        for (let j = -1; j < 2; j++) {
          const h = j ? 72 : 120;
          cone(20 * j, h / 2, 0, 45, h, 50, j ? 0x61ddee : 0xb495ff, 0, 0, -0.27 * j);
        }
        return;
      }
      for (let i = 0; i < 3; i++) {
        cone(0, 38 + i * 24, 0, 78 - i * 15, 51, 78 - i * 15, 0x125968);
        cone(0, 45 + i * 24, 0, 73 - i * 15, 48, 73 - i * 15, id === 2 ? 0xffab45 : snow);
      }
    });
  }
  function dockside(port, dock) {
    // Weathered cargo baskets, floats, rope, and stacked fish boxes.
    const trim = [0x168e8a, 0xd95636, 0x855cc7, 0xf17476, 0x2989ad][id];
    function crate(x, y, z, angle) {
      group(x, y, z, angle, 1, () => {
        box(0, 14, 0, 45, 28, 37, 0xaa572f);
        for (const k of [-1, 1]) {
          for (let j = 0; j < 3; j++) box(0, 5 + j * 9, k * 19, 46, 7, 2, 0xdf914c);
          box(k * 17, 15, 0, 5, 32, 42, 0xffc574);
          box(0, 15, k * 21, 18, 11, 1, trim);
          ball(0, 15, k * 22, 11, 6, 2, snow);
        }
        ball(0, 31, 0, 39, 7, 33, snow);
      });
    }
    for (let i = 0; i < 4; i++) crate(446, 0, 843 + i * 48, i * 0.14);
    crate(446, 34, 868, -0.21);
    for (let i = 0; i < 3; i++) {
      const z = 756 + i * 109;
      cyl(-95, 47, z, 11, 100, 11, wood);
      cyl(-95, 96, z, 18, 5, 18, navy);
      light(-95, 109, z, 16, 24, 16, 0xffd757);
      cone(-95, 128, z, 32, 17, 32, trim);
      if (i < 2)
        for (let k = 0; k < 8; k++) {
          const d = k / 8,
            h = 91 - 15 * sin(d * PI);
          box(-95, h, z + k * 13.6, 2.4, 2.4, 16, navy, 0.4 * cos(d * PI));
          cone(
            -95 + sin(t * 3 + k) * 2,
            h - 10,
            z + k * 13.6,
            13,
            19,
            13,
            [red, snow, lemon, trim][k % 4],
            PI,
            0,
            0.2 * sin(t * 4 + k),
          );
        }
    }
    // Raised smokehouse on its own piles, leaving the promenade clear.
    group(-157, 0, 858, PI / 2, 1, () => {
      for (const k of [-1, 1]) {
        cyl(k * 71, -7, 0, 15, 51, 15, wood);
        box(k * 69, 54, 30, 7, 108, 7, wood);
        box(k * 40, 111, 0, 91, 12, 109, trim, 0, 0, -k * 0.39);
        box(k * 40, 119, 0, 94, 8, 113, snow, 0, 0, -k * 0.39);
      }
      box(0, 5, 0, 163, 14, 98, wood);
      box(0, 51, -13, 145, 86, 60, trim);
      for (let j = -1; j < 2; j++) {
        box(42 * j, 70, 19, 34, 37, 5, navy);
        for (let k of [-1, 1]) box(42 * j + 7 * k, 70, 22, 12, 30, 2, 0xffcd6a);
        box(42 * j, 71, 24, 33, 3, 2, wood);
      }
      box(0, 35, 34, 143, 41, 23, 0xa85431);
      box(0, 56, 36, 149, 5, 28, 0xffb862);
      for (let j = -3; j <= 3; j++) ball(j * 18, 61, 36, 15, 6, 20, j % 2 ? 0xf26845 : 0xffe6a1);
      cyl(-45, 133, 0, 17, 61, 17, navy);
      for (let i = 0; i < 4; i++) {
        const f = (i * 0.25 + t * 0.32) % 1;
        ball(-45 + f * 26, 170 + f * 76, 0, 25 * (1 - f), 29 * (1 - f), 25 * (1 - f), 0xd6e8fa);
      }
    });
    for (let i = 0; i < 6; i++) {
      const x = 75 + i * 44;
      for (const z of [742, 956]) box(x, 0.65, z, 23, 0.6, 3, 0xffdf99);
    }
    for (let i = 0; i < 3; i++) {
      const q = t * 0.52 + i * 2.08;
      group(-452 + 181 * cos(q), 88 + 22 * sin(q * 2), 738 + 102 * sin(q), -q - PI / 2, 0.87, () => {
        ball(0, 0, 0, 25, 11, 12, snow);
        cone(14, 0, 0, 6, 10, 6, lemon, 0, 0, -PI / 2);
        for (const k of [-1, 1]) {
          const a = 0.56 * sin(7 * t + i);
          box(0, 10 * sin(a), k * 13 * cos(a), 10, 3, 23, snow, -k * a);
          box(0, 23 * sin(a), k * 25 * cos(a), 8, 3, 6, navy, -k * a);
        }
      });
    }
    // River marker poles and reeds at the water's edge.
    for (let j = 0; j < 7; j++) {
      const a = -717 + 9 * sin(j * 3),
        z = 131 + j * 57;
      for (let k = -2; k <= 2; k++) {
        const h = 14 + ((j * 7 + k * 17 + 60) % 29);
        cyl(a + k * 4, h * 0.5 - 19, z + k * 4, 3, h, 3, 0x548859, 0, 0, -k * 0.13);
        if (k % 2) ball(a + k * 6, h - 19, z + k * 4, 6, 14, 6, 0xb16a38);
      }
    }
  }
  function landscape(port, dock) {
    dockside(port, dock);
    if (id !== 0) {
      const accent = driver.colorsByPort[id];
      for (const x of [115, 255]) {
        cyl(x, 0.65, 804, 9, 1, 9, accent);
        for (let j = -1; j < 2; j++) box(x + j * 11, 1, 804, 4, 1, 20, accent, 0, -0.4);
      }
      // Island-specific waterfront landmarks outside the walking lanes.
      group(521, 0, 441, 0.15, 1, () => {
        if (id === 1) {
          for (let j = 0; j < 3; j++) {
            cyl(0, 22, 50 * j, 55, 46, 46, wood);
            for (let k = 0; k < 4; k++) cyl(0, 7 + k * 11, 50 * j, 57, 3, 47, navy);
            ball(0, 51, 50 * j, 46, 15, 42, accent);
          }
        } else if (id === 2) {
          cyl(0, 57, 0, 41, 134, 41, wood);
          group(-32, 96, 0, PI / 2, 1, () => {
            for (let j = 0; j < 8; j++) {
              const a = t * 0.7 + (j * PI) / 4;
              box(40 * cos(a), 40 * sin(a), 0, 82, 6, 8, wood, 0, 0, a);
              box(67 * cos(a), 67 * sin(a), 0, 33, 16, 6, j % 2 ? lemon : red, 0, 0, a);
            }
            ball(0, 0, 0, 19, 19, 19, lemon);
          });
        } else if (id === 3) {
          for (let j = 0; j < 3; j++) {
            cyl(0, 52, j * 56, 7, 123, 7, red);
            ball(0, 104, j * 56, 36, 53, 36, accent);
            for (let k of [-1, 1]) cyl(0, 104 + 24 * k, j * 56, 20, 4, 20, lemon);
          }
        } else {
          for (let j = 0; j < 7; j++) {
            const h = 65 + 47 * cos(j * 2.7);
            cone(0, h / 2, j * 26, 53, h + 40, 51, j % 2 ? 0x98f1ff : accent, 0, 0, 0.17 * sin(j));
            light(0, h + 25 + 9 * cos(t * 2 + j), j * 26, 6, 13, 6, snow);
          }
        }
      });
    }
    for (let i = 0; i < 58; i++) {
      let x = ((i * 163 + t * 6) % 720) - 180,
        z = ((i * 107) % 1200) - 420;
      light(x, -21.5, z, 8 + (i % 6) * 4, 1.3, 2, i % 3 ? 0x7adbea : 0xcbfbff);
    }
    // Forest continues behind the playable bank, including the outermost camera corners.
    const channel = id === 0 || id === 3;
    if (!channel) box(-145, 0, -686, 1420, 104, 718, 0xc7ddfb);
    else box(-545, 0, -544, 590, 104, 434, 0xc7ddfb);
    if (id === 2) box(-1360, -16, 30, 1100, 72, 1770, 0xc9dff6);
    for (let i = 0; i < 13; i++) {
      const a = i * 111 - 815,
        h = 160 + ((i * 113) % 186);
      if (channel && a > -165) continue;
      cone(a, 60, -430, 350, h * 1.6, 416, i % 2 ? 0x769ccb : 0x6889b5);
      cone(a, 60 + h * 0.4, -430, 188, h * 0.85, 221, 0xe3efff);
      if (a < 120 || a > 430) ball(a, 59, -247, 241, 92, 198, 0xe8f6ff);
      if (a < 120 || a > 430)
        group(a, 93, -234 + sin(i) * 33, 0, 1, () => pine(0, 0, 0.8 + (i % 4) * 0.19));
      if (id === 2) {
        const b = 470 - i * 73;
        ball(-993, 29, b, 371, 106, 223, 0xe7f5ff);
        group(-938 + cos(i) * 43, 65, b, 0, 1, () => pine(0, 0, 1.1 + (i % 3) * 0.34));
        cone(-1193, 47, b, 395, h * 1.55, 401, 0x829dc0);
        cone(-1193, 47 + h * 0.4, b, 195, h * 0.8, 205, snow);
      }
    }
    // The headwaters form a continuous terraced gorge, wrapping around the bend.
    const slate = [0x476483, 0x346878, 0x845575, 0x42838c, 0x605198][id];
    for (let i = -4; i < 11; i++) {
      const a = -535 + i * 66,
        z = -12 + 17 * sin(i * 1.52),
        h = 72 + (((i + 51) * 31) % 51);
      if (channel && a > -65) continue;
      const falls = i >= 3 && i <= 5;
      cyl(a, h * 0.5 - 35, z - 40, 114, h + 38, 152, slate, 0, i);
      cyl(a, h - 16, z - 40, 116, 18, 151, 0x8bbddd, 0, i);
      ball(a, h - 7, z - 40, 134, 32, 165, snow);
      if (!falls) {
        ball(a, 5, z + 34, 114, 64, 88, 0x7696ac);
        ball(a, 29, z + 33, 108, 27, 83, snow);
        group(a, h, -38 + z, 0, 1, () => pine(0, 0, 0.7 + (i % 4) * 0.23));
      }
      group(a - 13, h + 4, z - 131, 0, 1, () => pine(0, 0, 1.3 + (i % 5) * 0.24));
    }
    for (let j = 0; j < 12; j++) {
      const x = -372 + j * 16,
        z = 30 + cos(j * 0.58) * 6,
        top = 97 + cos(j * 0.74) * 5;
      box(x, top * 0.5 - 10, z, 17, top + 24, 44, j % 3 === 0 ? 0x62cef2 : 0x42b1ed, -0.13);
      ball(x, top, z - 8, 25, 20, 60, 0x8eeeff);
      light(x, top - ((t * 124 + j * 33) % 108), z + 24, 3 + (j % 3), 24 + (j % 4) * 6, 4, 0xc0fbff);
      ball(x, -9 + sin(t * 5 + j) * 4, z + 34, 41, 26, 34, 0xdafbff);
      ball(x + 8, -10, z + 48 + sin(j + t * 3) * 6, 37, 11, 26, snow);
      const u = (t * 1.45 + j * 0.39) % 1;
      light(x, -6 + sin(u * PI) * 24, z + 37 + u * 44, 6, 6, 6, snow);
    }
    for (let j = 0; j < 10; j++) {
      let a = -810 - 18 * sin(j),
        z = 18 + j * 43,
        h = 35 + 23 * cos(j * 0.9);
      ball(a, h * 0.35 - 18, z, 192, h + 60, 108, slate);
      ball(a, h * 0.86 + 2, z, 191, 24, 106, snow);
      group(a - 27, h * 0.86 + 10, z, 0, 1, () => pine(0, 0, 1 + (j % 4) * 0.19));
      ball(-719 + 7 * cos(j), -15, z, 44, 32, 49, 0x82a1b5);
      ball(-719 + 7 * cos(j), -2, z, 42, 12, 43, snow);
    }
    // Buoy line at the downstream edge. Driftwood and tiny floes continue out into the bay.
    for (let k = 0; k < 21; k++) {
      const x = -714 + k * 29,
        z = 537 + sin(t + k * 0.6) * 3;
      box(x, -19, z, 31, 3, 3, wood);
      ball(x, -17 + sin(t * 3 + k) * 2, z, 14, 16, 14, k % 2 ? red : snow);
    }
    for (let j = 0; j < 34; j++) {
      const x = -735 + ((j * 131) % 580),
        z = 690 + ((j * 83) % 380) + sin(t * 0.4 + j) * 8;
      cyl(x, -19, z, 38 + (j % 5) * 11, 14, 34 + (j % 3) * 12, 0x7ccce3, 0, j);
      cyl(x, -12, z, 37 + (j % 5) * 11, 6, 32 + (j % 3) * 12, snow, 0, j);
    }
    // Ice shelf behind the customer walkway
    for (let i = 0; i < 5; i++) {
      let z = 170 - i * 105;
      ball(503, -26, z, 298, 76, 185, 0x78cadf);
      ball(503, -11, z, 289, 61, 181, snow);
      pine(360 + (i % 3) * 57, z, 0.95 + (i % 4) * 0.23);
      pine(490, z + 32, 1.38);
    }
    // Distinct waterfront landmarks
    group(396, 13, 70, -0.47, 1, () => {
      if (id === 1 || id === 4) {
        for (let j = 0; j < 5; j++)
          cyl(0, j * 26, 0, 58 - j * 5, 26, 58 - j * 5, j % 2 ? snow : id === 1 ? red : 0x824ada);
        cyl(0, 123, 0, 53, 7, 53, navy);
        light(0, 141, 0, 34, 32, 34, lemon);
        cone(0, 168, 0, 56, 30, 56, red);
      } else {
        box(0, 34, 0, 92, 68, 80, port[6]);
        box(0, 30, 41, 23, 56, 4, wood);
        for (let j of [-1, 1]) {
          box(j * 29, 37, 41, 17, 24, 5, lemon);
          box(j * 27, 82, 0, 71, 12, 103, snow, 0, 0, -j * 0.57);
        }
        box(23, 100, -13, 15, 45, 16, wood);
        for (let j = 0; j < 4; j++)
          ball(
            25 + sin(t + j) * 6,
            120 + ((j * 13 + t * 18) % 52),
            -13,
            13 + j * 3,
            14 + j * 3,
            14 + j * 3,
            0xe3f4ff,
          );
      }
    });
    for (let i = 0; i < 32; i++) box(277, -6, 222 - i * 22, 120, 12, 21, i % 2 ? 0xd7975c : 0xe9aa6a);
    for (let i = 0; i < 9; i++) for (let j of [-1, 1]) post(277 + j * 57, 210 - i * 80, 19);
    box(186, -17, 685, 600, 28, 880, wood);
    let palette = [
      [0xe39c7b, 0xe59e7c, 0xe6a07c],
      [0xe39c69, 0xe7a26e, 0xe49e6a],
      [0xc87854, 0xda8255, 0xe59465],
      [0xeab376, 0xf1c98a, 0xe3ac78],
      [0x9b7693, 0xb38a9c, 0xbd949d],
    ][id];
    for (let i = 0; i < 40; i++) {
      let z = 256 + i * 22,
        q = 65 + ((i * 83) % 245);
      box((q - 114) / 2, -6.5, z, q + 113, 10, 21.5, palette[i % 3]);
      box((q + 486) / 2, -6.5, z, 485 - q, 10, 21.5, palette[(i + 1) % 3]);
    }

    for (let j = 0; j < 51; j++) {
      let z = 253 + j * 17;
      if (![0, 2].includes(id) || z < 521 || z > 663) post(482, z, 21);
      if (z > 663 || (![0, 1].includes(id) && z >= 532)) post(-110, z, 21);
    }
    for (let j = 0; j <= 35; j++)
      if (![0, 4].includes(id) || Math.abs(-185 + j * 17) > 69) post(-110 + j * 17, 1120, 21);
    for (let j = 0; j <= 34; j++) {
      let a = -103 + j * 17;
      if ((!channel || abs(a - 75) > 69) && (a < 202 || a > 353)) post(a, 251, 19);
    }
    for (let j = 0; j < 9; j++) {
      let z = 401 - j * 79;
      ball(-756, -17, z, 107, 39, 146, 0xc0e1fc);
      pine(-757 + sin(j) * 17, z, 1.3);
    }
    // Lantern line and striped eaves over the customer side of the pass.
    for (const a of [202, 353]) {
      cyl(a, 59, 214, 9, 130, 9, wood);
      cyl(a, 125, 214, 13, 9, 13, lemon);
    }
    for (let i = 0; i < 11; i++) {
      const a = 196 + i * 16,
        c = i % 2 ? snow : port[5];
      box(a, 115, 208, 16, 6, 54, c, 0.22);
      ball(a, 106, 234, 16, 18, 8, c);
      if (i % 2) light(a, 93, 230, 8, 11, 8, 0xffd564);
    }
    // Moored skiff, floats, lanterns and pier furniture
    for (let j of [444]) {
      cyl(j, 59, 277, 6, 118, 6, navy);
      box(j, 121, 277, 24, 5, 24, navy);
      light(j, 106, 277, 17, 26, 17, 0xffd24b);
      cyl(j, 93, 277, 19, 4, 19, wood);
      cone(j, 131, 277, 35, 19, 35, port[6]);
    }
    for (let k = 0; k < 3; k++) {
      let a = 420 + (k % 2) * 34,
        b = 335 + 31 * k;
      cyl(a, 19, b, 34, 38, 34, wood);
      for (let j of [7, 29]) cyl(a, j, b, 36, 5, 36, navy);
      cyl(a, 39, b, 30, 3, 30, 0xf5c38b);
      ball(a, 41, b, 25, 5, 29, snow);
    }
    for (let j = 0; j < 2; j++) {
      let a = j ? 365 : -47;
      for (let k of [-1, 1]) {
        box(a + k * 33, 14, 1055, 9, 30, 42, wood);
        box(a, 15, 1055 + k * 39, 98, 9, 14, 0xa54a26);
      }
      for (let k = -1; k <= 1; k++) box(a, 32, 1055 + k * 15, 101, 6, 14, 0xf0af5c);
      cyl(a, 42, 1055, 10, 16, 10, port[6]);
      ball(a, 52, 1055, 17, 9, 17, snow);
      if (j < id || id === 4) person(a + 20, 1020, 0.76, 0.5, coats[id], false, j);
    }
    // The local bow is +X. Yaw follows the tangent of an oval trip out and back.
    const u = dock.depart ? 1 - min(1, dock.depart / 5) : 0;
    const a = 2 * PI * u * u * (3 - 2 * u),
      bx = 320 + 117 * sin(a),
      bz = 1197 + 193 * (1 - cos(a));
    const yaw = -Math.atan2(193 * sin(a), 117 * cos(a));
    if (u > 0) {
      for (let j = 1; j <= 16; j++) {
        const s = u - j * 0.009;
        if (s < 0) break;
        const b = 2 * PI * s * s * (3 - 2 * s);
        for (const k of [-1, 1]) {
          const r = k * (14 + j * 1.6);
          ball(
            320 + (117 + r) * sin(b),
            -20,
            1197 + 193 - (193 + r) * cos(b),
            15 - j * 0.64,
            3,
            14 - j * 0.58,
            0xb6f8ff,
          );
        }
      }
    }
    group(bx, -9 + sin(t * 2) * 2, bz, yaw, 1, () => {
      ball(0, 0, 0, 168, 43, 78, navy);
      ball(1, 6, 0, 166, 35, 78, port[6]);
      ball(1, 13, 0, 159, 27, 73, snow);
      ball(0, 17, 0, 150, 22, 68, wood);
      box(-18, 37, 0, 49, 32, 49, 0xffebbc);
      for (const k of [-1, 1]) {
        for (const m of [-1, 1]) box(-18 + 11 * m, 44, 24.7 * k, 17, 13, 2, navy);
        box(-18, 49, 26 * k, 39, 2, 2, 0x71d6eb);
        ring(-22, 30, k * 28, 22, 22, 22, red);
        box(47, 24, k * 15, 37, 5, 4, snow, 0, k * 0.46);
      }
      box(7, 44, 0, 2, 14, 39, navy);
      box(-18, 56, 0, 57, 7, 56, red);
      cyl(-31, 68, 0, 13, 22, 13, navy);
      cyl(-31, 75, 0, 15, 6, 15, lemon);
      cyl(-5, 77, 0, 3, 43, 3, wood);
      for (let j = 0; j < 6; j++) box(-8 - j * 4, 91, sin(t * 6 - j) * 3, 5, 14 - j * 2, 2, red);
      light(58, 29, 0, 8, 7, 8, lemon);
      if (u > 0 && u < 0.55)
        for (const z of [-11, 11]) {
          box(26, 35, z, 26, 22, 20, 0xce7b36);
          box(26, 35, z, 6, 24, 21, lemon);
        }
      if (u > 0)
        for (let j = 0; j < 5; j++) {
          const q = (j * 0.2 + t * 0.9) % 1;
          ball(
            -32 - q * 64,
            83 + q * 40,
            5 * sin(q * 8),
            13 + 10 * q,
            14 + 9 * q,
            11 + 10 * q,
            0xe3f4ff,
          );
        }
    });
  }
  const actors = [],
    addActor = (geometry, n, ink = 0.031) => {
      const b = new Batch(scene, geometry, n, { ink });
      geometry.dispose();
      actors.push(b);
      return b;
    };
  const sea = surfaces(scene);
  const guests = ['pom', 'bear', 'fox', 'fur'].map((hat) => addActor(makePerson({ hat, lo: 1 }), 64));
  const heroes = ['fur', 'captain', 'crown'].map((hat, i) =>
    addActor(
      makePerson({ hat, pack: 1, trim: '#ffca41', acc: i === 2 ? '#f3386f' : '#193d70' }),
      1,
      0.024,
    ),
  );
  const stockFish = species.map((types) =>
    types.map((f, i) => addActor(creature(f, false, i === 0), 264, 0.026)),
  );
  const prize = addActor(creature(species[0][0], true, true), 160);
  const plates = dishes.map((type) => addActor(meal(type), 140, 0.012));
  const frameNet = addActor(netFrame(), 1, 0.016);
  const cart = new T.Vector3();
  let rank = 1,
    driver;
  function swimmer(f) {
    if (f.rest > 0) return;
    const size = [30, 47, 63][f.kind] * max(0.01, f.growth ?? 1);
    const spot = f.gold ? prize : stockFish[id][f.kind];
    cart.set(f.x, -18 + sin(t * 3 + f.i) * 1.6, f.z).applyMatrix4(origin);
    bound.center.copy(cart);
    bound.radius = 92;
    if (!visible.intersectsSphere(bound)) return;
    spot.add(
      cart.x,
      cart.y,
      cart.z,
      f.dir,
      size,
      0xffffff,
      t * 9 + f.phase,
      0.39,
      0,
      0,
      f.hold ? 0.15 * sin(t * 34) : 0,
    );
    shadow(f.x + 4, -21, f.z + 6, size * 0.52, 0.2, size * 0.98, navy, 0, f.dir);
    if (driver.finder && f.kind === 2) {
      const size = 72 + sin(t * 4) * 6;
      ring(f.x, -12, f.z, size, size, size, lemon, -PI / 2);
      cone(f.x, 38 + sin(t * 4) * 6, f.z, 13, 16, 13, lemon, PI);
    }
    if (f.kind === 2 || f.gold) light(f.x + sin(t * 4) * 20, 8 + sin(t * 7) * 4, f.z, 4, 8, 4, lemon);
  }
  function dish(x, y, z, hot, k = 1) {
    cart.set(x, y - 3, z).applyMatrix4(origin);
    if (hot) plates[id].add(cart.x, cart.y, cart.z, 0.15, 40 * k);
    else
      stockFish[id][0].add(cart.x, cart.y + 5, cart.z, 1.13, 27 * k, 0xffffff, t * 3, 0.04, 0, 0, 1.16);
  }
  function person(x, z, k, rot, coat, moving, phase, hero = false, carry = 0, hot = 0, action = 0) {
    const stride = moving ? sin(t * 15 + phase) : 0,
      swim = x < -110 && z < 525;
    cart.set(x, Math.abs(stride) * 3 + sin(t * 3 + phase) * 0.7, z).applyMatrix4(origin);
    const b = hero ? heroes[stars >= 3 || rank >= 16 ? 2 : rank >= 6 ? 1 : 0] : guests[phase % 4];
    b.add(
      cart.x,
      cart.y,
      cart.z,
      rot,
      hero ? 42 : 38 * k,
      coat,
      t * 15 + phase,
      moving ? 0.84 : 0.055,
      carry || swim ? 1.23 : phase % 3 === 0 ? 0.34 : 0,
      swim ? 0.25 : 0,
      -stride * 0.038,
    );
    if (!swim) shadow(x + 4, 1, z + 4, 46 * k, 0.4, 32 * k, navy);
    group(x, 0, z, rot, k, () => {
      if (hero && !carry)
        for (let i = 0; i < min(bills, 13); i++) {
          let bend = sin(t * 6 - i * 0.22) * i * 0.25;
          box(bend, 22 + i * 5, -24, 24, 4.7, 14, 0x28b84b);
          box(bend, 24 + i * 5, -24, 23, 1.5, 13, 0x8bef4d);
          box(bend, 24.8 + i * 5, -24, 6, 1, 7, 0x227831);
        }
      if (!swim)
        for (let i = 0; i < min(21, carry); i++) {
          dish(sin(t * 6 - i * 0.23) * i * 0.29, 34 + i * 7, 24, i < hot, 1.23);
        }
    });
    if (hero && swim) {
      const n = driver.net;
      const cx = x + sin(n.dir) * n.radius * 0.58,
        cz = z + cos(n.dir) * n.radius * 0.58;
      frameNet.add(base + cx, -19, baseZ + cz, n.dir, n.radius, 0xffffff, 0, 0, 0, 0, 0, 38);
      for (let i = 0; i < min(carry, 18); i++) {
        const a = i * 2.39,
          r = Math.sqrt(((i % 10) + 0.5) / 10) * n.radius * 0.7;
        stockFish[id][0].add(
          base + cx + sin(a) * r,
          -13 + Math.floor(i / 10) * 10,
          baseZ + cz + cos(a) * r,
          a,
          24,
          0xffffff,
          t * 13 + i,
          0.32,
          0,
          0,
          0.7,
        );
      }
    }
  }
  let facing = 0.55,
    bills = 0;
  // Three-dimensional construction sites. The paid edge stays lit between visits.
  function tile(i, { u, v, cost, ready, lv, paid, total }, active) {
    if (cost < 0) return;
    const to = driver.gates.indexOf(i),
      tint = to > 0 ? driver.colorsByPort[to] : ready ? 0x2eedaa : 0x789bc2;
    const accent = ready ? lemon : 0xc2dcf4;
    group(u, 0, v, 0.89, 1, () => {
      shadow(0, 1, 3, 111, 1, 101, navy);
      for (const [h, size, c] of [
        [2, 100, navy],
        [4, 96, tint],
        [6, 88, 0x163754],
      ]) {
        box(0, h, 0, size, 2.1, size - 24, c);
        box(0, h + 0.1, 0, size - 24, 2.1, size, c);
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            box(a * (size / 2 - 12), h + 0.2, b * (size / 2 - 12), 16.7, 2.1, 16.7, c, 0, PI / 4);
      }
      for (let j = -2; j <= 2; j++) {
        box(12 * j, 7.5, 0, 0.8, 0.5, 73, 0x376083);
        box(0, 7.6, 12 * j, 73, 0.5, 0.8, 0x376083);
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          box(a * 41, 8, b * 26, 6, 3, 19, accent);
          box(a * 26, 8, b * 41, 19, 3, 6, accent);
          cyl(a * 35, 9, b * 35, 6, 4, 6, snow);
        }
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6;
        box(
          sin(a) * 31,
          8.5,
          cos(a) * 31,
          13,
          2.5,
          4,
          j < (12 * paid) / total ? 0x52ffa7 : ready ? 0x46c9df : 0x5683a6,
          0,
          a,
        );
      }
      if (ready)
        for (let k = 0; k < 5; k++) {
          const a = t * 0.95 + k * 1.257,
            f = (t * 1.1 + k * 0.2) % 1;
          light(38 * sin(a), 10 + f * 46, 38 * cos(a), 3, 6 * sin(PI * f) + 1, 3, accent);
        }
      group(0, (active ? 88 : 28) + 4 * sin(t * 3), 0, sin(t * 1.6) * 0.31, active ? 0.72 : 1, () => {
        if (to > 0) {
          ball(0, 0, 0, 59, 25, 48, 0x76504b);
          cyl(0, 8, 0, 54, 9, 47, tint);
          for (let k of [-1, 1]) {
            if (to === 4)
              cone(k * 11, 26, 0, 20, k > 0 ? 47 : 32, 19, k > 0 ? 0xc1acff : 0x95ecff, 0, 0, -0.18 * k);
            else if (to === 1) {
              cyl(k * 11, 21, 0, 14, 24, 14, snow);
              cyl(k * 11, 23, 0, 15, 7, 15, red);
              cone(k * 11, 38, 0, 21, 12, 21, red);
            } else {
              cyl(k * 11, 18, 0, 6, 18, 6, wood);
              if (to === 2) cone(k * 11, 31, 0, 27, 40, 27, 0xff842e);
              else ball(k * 11, 29, 0, 30, 31, 28, 0xff92cc);
            }
          }
          box(0, 12, 16, 30, 4, 16, 0xffd294);
        } else if (i === 6 && id === 1) {
          cyl(-10, -5, 0, 29, 8, 29, navy);
          box(-10, 14, 0, 9, 38, 10, lemon);
          box(2, 34, 0, 53, 8, 11, lemon);
          box(-19, 27, 0, 12, 11, 12, red);
          cyl(22, 18, 0, 2, 27, 2, navy);
          box(22, 3, 0, 17, 14, 15, wood);
          box(22, 3, 0, 4, 15, 16, lemon);
        } else if (i === 6 && id === 2) {
          ring(-4, 13, 0, 42, 42, 42, lemon);
          box(15, -7, 0, 9, 29, 9, navy, 0, 0, 0.7);
          ball(-4, 13, 0, 34, 34, 6, 0x33cbd9);
          ball(-9, 21, 4, 11, 6, 4, snow);
          light(-3, 12, 5, 9, 17, 4, lemon);
        } else if (i === 6 && id === 3) {
          cyl(0, 0, 0, 55, 7, 40, snow);
          ball(0, 5, 0, 39, 14, 30, red);
          for (const k of [-1, 1])
            for (let j = 0; j < 3; j++)
              ball(k * (16 + j * 4), 10 + j * 6, 0, 25, 9, 10, snow, 0, 0, k * 0.46);
          cone(0, 22, 0, 19, 32, 14, lemon, PI, 0, -0.4);
        } else if (i === 6 && id === 4) {
          cyl(0, 0, 0, 42, 13, 42, lemon);
          for (let j = 0; j < 6; j++) {
            const a = (j * PI) / 3;
            cone(18 * sin(a), 15, 18 * cos(a), 16, 29, 16, lemon);
            ball(18 * sin(a), 30, 18 * cos(a), 7, 7, 7, red);
          }
          ball(0, 5, 21, 12, 14, 7, 0x1ee5fc);
        } else if (i === 3) {
          ring(0, 14, 0, 47, 47, 47, lemon);
          for (let k = -2; k <= 2; k++) {
            box(k * 7, 14, 0, 1.8, Math.sqrt(423 - 49 * k * k) * 2, 2, snow);
            box(0, 14 + k * 7, 0, Math.sqrt(423 - 49 * k * k) * 2, 1.8, 2, snow);
          }
          cyl(0, -11, 0, 6, 21, 6, wood);
        } else if (i === 0) {
          ball(0, 6, 0, 33, 30, 31, 0xffc28a);
          for (const k of [-1, 1]) ball(k * 6, 7, 14, 4, 6, 4, navy);
          cyl(0, 17, 0, 46, 5, 39, lemon);
          ball(0, 19, 0, 35, 23, 32, lemon);
          cyl(0, 18, 0, 36, 5, 33, red);
          box(0, -8, 0, 30, 9, 22, 0x2eabbe);
        } else if (i === 1) {
          box(0, 4, 0, 50, 24, 36, navy);
          box(0, 15, 0, 46, 5, 33, red);
          for (let k = -3; k <= 3; k++) box(6 * k, 18, 0, 3, 3, 33, 0x686973);
          for (let k = -1; k <= 1; k++) cone(k * 11, 27, 0, 14, 19 + 7 * sin(8 * t + k), 14, lemon);
        } else if (i === 2) {
          box(0, 3, 0, 54, 17, 30, navy);
          for (let k = -2; k <= 2; k++) cyl(k * 10, 3, 15, 8, 3, 8, snow, PI / 2);
          const u = ((t * 20) % 30) - 15;
          box(u, 21, 0, 19, 19, 19, wood);
          box(u, 21, 0, 5, 20, 20, lemon);
        } else if (i === 5) {
          ball(0, 0, 0, 61, 23, 29, navy);
          box(-5, 12, 0, 33, 20, 22, snow);
          box(-5, 16, 11, 26, 8, 2, 0x228cc8);
          box(-5, 24, 0, 39, 6, 27, red);
          cyl(-15, 31, 0, 8, 14, 8, navy);
        } else {
          cyl(0, 6, 0, 37, 27, 33, snow);
          for (let k = -1; k <= 1; k++) ball(k * 14, 20 - abs(k) * 3, 0, 26, 26, 24, snow);
          cyl(0, 0, 0, 38, 7, 34, red);
          light(0, 11, 18, 11, 11, 5, lemon);
        }
      });
    });
  }
  function draw(state) {
    let { p, port, x, y, walk, heading, cast, queue, heat, goal, coat, guide, dt } = state;
    driver = state;
    rank = state.rank;
    actors.forEach((b) => b.begin());
    sea.update(
      state.t,
      state.docks,
      ['#246bc0', '#0b9a98', '#5b55ba', '#1a95bf', '#2d347f'][state.p.id],
    );
    stars = state.stars;
    bills = state.bills;
    t = state.t;
    id = p.id;
    color = port[5];
    for (let m of batches) m.count = 0;
    let q = 1 - Math.exp(-dt * 5);
    [base, baseZ] = state.islands[p.id];
    if (!dt) {
      ox = base + x;
      oz = y + baseZ;
    }
    ox +=
      (base +
        x +
        max(-55, min(55, (100 - x) * 0.35)) * max(0, 1 - max(0, abs(x - 100) - 150) / 120) -
        ox) *
      q;
    sun.position.x = ox - 370;
    sun.target.position.x = ox;
    sun.position.z = oz + 180;
    sun.target.position.z = oz;
    oz += (baseZ + y + 6 - oz) * q;
    angle += (0.89 - angle) * q;
    let distance = H * 1.46,
      tilt = 0.865;
    camera.position.set(
      ox + distance * sin(angle) * cos(tilt),
      distance * sin(tilt),
      oz + distance * cos(angle) * cos(tilt),
    );
    camera.lookAt(ox, 0, oz);
    camera.updateMatrixWorld();
    visible.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );

    for (let dock of state.docks) {
      if (dock.locked) continue;
      const [offset, dz] = state.islands[dock.id];
      if (abs(dz + 550 - oz) > 2020) continue;
      if (Math.abs(offset + 185 - ox) > 1950) continue;
      const main = dock === state.p;
      id = dock.id;
      color = state.ports[id][5];
      group(offset, 0, dz, 0, 1, () => {
        landscape(state.ports[id], dock);
        const p = dock,
          queue = main ? state.queue : 0,
          heat = main ? state.heat : 0;
        if (id === 0) {
          // Every bridge starts at the hub. Local bridge +X runs toward the new island.
          for (const [to, x0, z0, yaw, length] of [
            [1, 486, 591, 0, 800],
            [2, -114, 591, PI, 800],
            [3, 75, 1125, -PI / 2, 1000],
            [4, 75, 245, PI / 2, 1000],
          ]) {
            const paint = state.colorsByPort[to];
            group(x0, 0, z0, yaw, 1, () => {
              if (state.docks[to].locked) {
                box(0, 16, 0, 10, 26, 125, wood);
                for (let j = 0; j < 7; j++)
                  box(-6, 18, j * 17 - 51, 3, 23, 11, j % 2 ? paint : snow, 0.21);
                for (let k of [-1, 1]) post(0, k * 62, 38);
                return;
              }
              const start = state.built === to ? state.buildTime : 0;
              for (let j = 0; j < length / 40; j++) {
                const lift = max(0, start - 0.94 * (1 - (j * 40) / length)) * 100;
                box(20 + 40 * j, -6 - lift, 0, 39.6, 12, 126, j % 2 ? 0xf0af6a : 0xe9a35a);
                for (const k of [-1, 1]) box(20 + 40 * j, 1 - lift, 48 * k, 38, 2, 6, paint);
              }
              for (const k of [-1, 1]) {
                box(length / 2, 15 - start * 90, 66 * k, length, 7, 7, wood);
                for (let j = 0; j <= 10; j++) {
                  const xx = (j * length) / 10;
                  post(xx, 66 * k, 35);
                  if (j % 2 === 0) {
                    cyl(xx, 49, 66 * k, 6, 39, 6, navy);
                    light(xx, 74, 66 * k, 14, 19, 14, 0xffda73);
                    cone(xx, 87, 66 * k, 23, 11, 23, paint);
                  }
                }
              }
            });
          }
        }
        if (p.hand >= 120) {
          cyl(191, 63, 254, 5, 126, 5, wood);
          ball(191, 129, 254, 11, 11, 11, lemon);
          for (let i = 0; i < 8; i++)
            box(187 - i * 6, 110, 254 + sin(t * 5 - i * 0.8) * 4, 7, 28 - i, 4, lemon);
        }
        state.schools[id].forEach(swimmer);
        // Each star restores the next section of the beacon.
        group(410, 0, 781, 0.5, 1, () => {
          cyl(0, 8, 0, 85, 16, 85, navy);
          for (let j = 0; j < p.lights; j++) {
            cyl(0, 31 + j * 31, 0, 62 - j * 6, 32, 62 - j * 6, j === 1 ? red : snow);
            box(0, 32 + j * 31, 32 - j * 3, 11, 15, 4, 0x243759);
            light(0, 32 + j * 31, 34 - j * 3, 8, 11, 4, lemon);
          }
          if (p.lights === 3) {
            cyl(0, 114, 0, 70, 9, 70, navy);
            light(0, 132, 0, 40, 36, 40, lemon);
            cone(0, 161, 0, 72, 32, 72, red);
            for (let j = 0; j < 7; j++)
              light(
                sin(t * 2) * (25 + 12 * j),
                132,
                cos(t * 2) * (25 + 12 * j),
                7 - j * 0.75,
                7 - j * 0.75,
                7 - j * 0.75,
                lemon,
              );
          }
        });
        if (p.freight) {
          for (let a of [142, 240]) post(a, 1070, 48);
          box(191, 14, 1073, 90, 28, 58, wood);
          box(191, 29, 1073, 94, 5, 61, 0xf6be74);
          for (let j = 0; j < min(9, Math.ceil((p.cases * 9) / quota(p))); j++) {
            box(161 + (j % 3) * 30, 44 + Math.floor(j / 3) * 25, 1074, 29, 23, 30, 0xbc6331);
            box(161 + (j % 3) * 30, 44 + Math.floor(j / 3) * 25, 1074, 6, 24, 31, lemon);
          }
          person(231, 1112, 0.86, 3, 0x2b6fbe, false, 3);
        }
        if (p.recipe) {
          for (let a of [206, 350]) {
            post(a, 239, 83);
            light(a, 90, 239, 19, 21, 19, lemon);
          }
          for (let j = 0; j < 7; j++) {
            const q = (j * PI) / 6;
            light(219 + j * 20, 94 - 11 * sin(q), 240, 7, 9, 7, j % 2 ? lemon : 0xff8664);
          }
        }
        for (let i = 0; i < 7; i++)
          person(
            277 + sin(i + queue) * 5,
            202 - (i + queue) * 61,
            0.82,
            0.22,
            coats[(i + p.served) % 5],
            queue > 0,
            i + p.served,
          );
        if (queue > 0)
          person(277 + 148 * (1 - queue), 196, 0.82, 1.6, coats[(p.served + 4) % 5], true, 0);
        for (let a of [227, 329]) for (let z of [233, 265]) box(a, 18, z, 9, 36, 9, wood);

        box(278, 41, 249, 152, 11, 52, 0xf6a744);
        for (let j of [-1, 1]) box(278, 46.6, 249 + j * 9, 150, 0.4, 1.4, wood);
        if (queue > 0) dish(278, 50, 245, true);

        if (p.lv[1])
          for (let n = 0; n < p.lv[1]; n++) {
            cyl(100 + n * 25, 37, 466, 15, 69, 15, navy);
            cyl(100 + n * 25, 70, 466, 18, 8, 18, red);
            if (p.raw)
              ball(100 + n * 25 + sin(t * 3) * 6, 80 + ((t * 34 + n * 21) % 46), 466, 13, 13, 13, snow);
          }
        for (let j = 0; j < p.lv[0]; j++) {
          let wave = sin(t * 1.7 + j * 2);
          group(0, -25, 0, 0, 1, () =>
            person(
              -189 + wave * 45,
              442 - j * 58,
              0.83,
              wave > 0 ? 1.7 : -1.6,
              coats[j],
              true,
              j,
              false,
              wave > 0 ? 2 : 0,
            ),
          );
        }
        function stock(u, v, count, hot) {
          box(u, 1, v, 77, 2, 77, 0x814729);
          box(u, 2.4, v, 71, 1.5, 71, 0xb97a51);
          for (let a of [-1, 1])
            for (let b of [-1, 1]) {
              box(u + a * 25, 4, v + b * 35, 21, 2.4, 4, hot ? lemon : 0x9fe5ff);
              box(u + a * 35, 4, v + b * 25, 4, 2.4, 21, hot ? lemon : 0x9fe5ff);
            }
          if (!count) {
            const paint = hot ? 0xffdb86 : 0xa9eeff;
            if (hot) {
              cyl(u, 3.8, v, 42, 1, 42, paint);
              cyl(u, 4.4, v, 34, 1, 34, 0xbc7544);
              ball(u, 5, v, 27, 1.6, 19, paint, 0, -0.52);
              for (let j = -1; j < 2; j++) box(u + j * 5, 6, v, 1.7, 0.8, 11, 0xac6036, 0, 0.4);
            } else {
              ball(u + 3, 4, v, 32, 1.7, 19, paint);
              for (const j of [-1, 1]) box(u - 14, 4, v + j * 4, 13, 1.5, 6, paint, 0, j * 0.63);
              cyl(u + 11, 5, v - 2, 4, 1, 4, navy);
            }
          }
          for (let j = 0; j < min(40, count); j++)
            dish(
              u + (j % 2 ? 16 : -16),
              8 + Math.floor(j / 4) * 7,
              v + (j % 4 > 1 ? 16 : -16),
              hot,
              1.2,
            );
        }
        stock(-55, 472, p.supply || 0, false);
        stock(150, 576, p.raw, false);
        stock(150, 413, p.done, true);
        if (state.crane) {
          const yaw = -0.8 + sin(t * 1.6) * 0.52;
          group(-80, 0, 365, yaw, 1, () => {
            cyl(0, 7, 0, 45, 14, 45, navy);
            cyl(0, 48, 0, 13, 94, 13, lemon);
            box(0, 98, 26, 12, 10, 89, lemon);
            box(0, 88, -12, 28, 21, 21, red);
            cyl(0, 69, 65, 2, 58, 2, navy);
            box(0, 40, 65, 29, 18, 26, wood);
            box(0, 45, 65, 31, 4, 28, lemon);
          });
        }
        if (p.lv[2]) {
          box(227, 6, 412, 105, 12, 34, navy);
          box(277, 6, 350, 34, 12, 158, navy);
          for (let j = 0; j < 24; j++) {
            let n = (j * 10 + t * 52) % 240;
            if (n < 100) box(177 + n, 13, 412, 8, 2, 31, 0x43526a);
            else box(277, 13, 512 - n, 31, 2, 8, 0x43526a);
          }
          if (p.done || p.raw || heat > 0)
            for (let j = 0; j < 3; j++) {
              let n = (j * 80 + t * 83) % 240;
              dish(min(277, 177 + n), 18, min(412, 512 - n), true);
            }
          box(45, 5, 573, 150, 10, 31, navy);
          box(-29, 5, 532, 31, 10, 111, navy);
          for (let j = 0; j < 24; j++) {
            let n = (j * 10 + t * 61) % 240;
            if (n < 93) box(-29, 11, 480 + n, 29, 2, 8, 0x536279);
            else box(n - 122, 11, 573, 8, 2, 29, 0x536279);
            if (j % 8 === 0 && p.lv[0]) dish(max(-29, n - 122), 16, min(573, 480 + n), false);
          }
        }
        group(0, 0, 74, 0, 1, () => {
          // Firebox, coals, moving flames and smoke
          for (let j of [-1, 1])
            for (let i of [-1, 1]) box(150 + 36 * i, 14, 422 + 21 * j, 9, 28, 9, navy);
          box(150, 28, 422, 92, 28, 65, navy);
          box(150, 33, 422, 96, 12, 68, 0x67778c);
          box(150, 40, 422, 87, 6, 56, p.raw || heat > 0 ? red : 0x502035);
          for (let j = 0; j < 10; j++) box(110 + j * 9, 45, 422, 4, 4, 62, navy);
          for (let j = 0; j < 3; j++)
            ball(128 + j * 21, 28, 457, 10, 10, 7, j < p.lv[1] ? lemon : 0xbdc9dc);
          if (p.raw || heat > 0) {
            for (let j = 0; j < 8; j++) {
              let a = t * 10 + j * 4;
              light(
                118 + j * 9,
                50,
                422 + sin(j * 3) * 13,
                10,
                14 + sin(a) * 13,
                10,
                j % 2 ? lemon : 0xff7814,
              );
            }
            for (let j = 0; j < 4; j++)
              ball(
                122 + j * 17 + sin(t * 3 + j) * 8,
                66 + ((t * 41 + j * 21) % 60),
                422,
                9,
                11,
                10,
                snow,
              );
            dish(152, 51, 424, true, 1.3);
          }
        });
      });
    }
    id = p.id;
    color = port[5];
    group(base, 0, baseZ, 0, 1, () => {
      state.tiles.forEach((pad, i) => tile(i, pad, i === state.standing, state.progress));
      if (goal) ring(goal[0], 2, goal[1], 23, 23, 23, snow, -PI / 2);
      if (x < -109 && y <= 520) facing = state.net.dir;
      else if (walk)
        facing += Math.atan2(sin(heading - facing), cos(heading - facing)) * min(1, dt * 17);
      else {
        let a = cast > 0 ? 3.15 : p.bag + p.plates ? 1.72 : 0.45;
        facing += Math.atan2(sin(a - facing), cos(a - facing)) * min(1, dt * 10);
      }
      let wading = x < -110 && y < 525;
      if (wading) {
        ring(x, -20, y, 51 + sin(t * 9) * 7, 51 + sin(t * 9) * 7, 51, 0xc8f7ff, -PI / 2);
        for (let j = 0; j < 9; j++)
          light(x + sin(j * 3) * 23, -18 + 4 * sin(j + t * 8), y + cos(j * 3) * 19, 4, 4, 4, snow);
      }
      group(0, wading ? -29 : 0, 0, 0, 1, () => {
        person(x, y, 1.02, facing, coat, walk, 0, true, p.plates + p.bag, p.plates, cast * 4);
      });
    });
    for (let m of batches) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    actors.forEach((b) => b.end());
    renderer.render(scene, camera);
  }
  function dispose() {
    for (let m of batches) {
      m.geometry.dispose();
      m.material.dispose();
      m.dispose();
    }

    actors.forEach((b) => b.dispose());
    sea.dispose();
    renderer.dispose();
  }
  return { resize, draw, project, unproject, dispose };
}
