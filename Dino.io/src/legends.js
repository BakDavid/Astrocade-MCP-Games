// Legend forms use the same local axes and instanced geometry as the wild dinos.
// The origin stays on the ground between the feet so cosmetic choices never alter combat.
export function legend(id, p, o, t, colors) {
  const { sin, cos, PI, max } = Math;
  const [, skin, dark, edge, gem] = colors,
    ivory = "fff3cc",
    black = "15152d",
    gold = "ffc32b",
    white = "ffffff";
  const quad = [1, 2, 3, 8, 10].includes(id),
    metal = id === 6,
    ghost = id === 8;
  const walk = sin(o.step),
    y = (quad ? 0.91 : 1.04) + 0.075 * Math.abs(walk),
    flap = sin(t * 4),
    grow = Math.floor(o.lv / 5);
  const sides = [-1, 1];
  function spike(color, x, h, z, r, len, rx = 0, rz = 0) {
    p(color, x, h, z, r, len, r, "cone", rx, rz);
  }
  function plate(color, x, h, z, a, b, c, rx = 0, rz = 0) {
    p(color, x, h, z, a, b, c, "rock", rx, rz);
  }
  function orb(color, x, h, z, r) {
    p(color, x, h, z, r);
  }
  function head(x, h, z, r, base = skin, accent = dark, snout = 0.69) {
    function part(col, a, b, c, d, e = d, f = d, k = "ball", rx = 0, rz = 0) {
      p(col, x + r * a, h + r * b, z + r * c, r * d, r * e, r * f, k, rx, rz);
    }
    part(base, 0, 0, 0, 0.74, 0.66, 0.72);
    part(ghost ? dark : ivory, 0, -0.31, 0.54, 0.51, 0.19, snout * 0.87);
    part("451c36", 0, -0.18, 0.56, 0.58, 0.12, snout * 0.9);
    part(base, 0, 0.015, 0.54, 0.62, 0.32, snout);
    for (const j of sides) {
      part(accent, j * 0.24, 0.25, 0.54 + snout * 0.61, 0.07, 0.045, 0.095);
      part(ghost ? black : white, j * 0.548, 0.167, 0.37, 0.21, 0.241, 0.205);
      part(ghost ? gem : black, j * 0.606, 0.18, 0.466, 0.155, 0.171, 0.143);
      part(white, j * 0.66, 0.254, 0.542, 0.056);
      part(accent, j * 0.528, 0.373, 0.36, 0.15, 0.082, 0.28, "ball", 0.39, j * 0.31);
      for (let k = 0; k < 2; k++) part(white, j * (0.51 - 0.16 * k), -0.22, 0.68 + snout * (0.08 + 0.5 * k), 0.079, 0.23, 0.09, "cone", PI);
    }
  }
  // Different strides and limb proportions for heavy, bipedal and skeletal forms.
  if (!ghost) {
    p(skin, 0, y, 0, quad ? 0.8 : 0.64, 0.65, quad ? 1.19 : 0.93);
    p(ivory, 0, y - 0.14, 0.26, 0.56, 0.54, 0.71);
  }
  for (const j of sides) {
    for (const k of quad ? [-1, 1] : [-1]) {
      const phase = k * j,
        x = j * (quad ? 0.57 : 0.48),
        z = (quad ? k * 0.62 : -0.16) + walk * phase * 0.25,
        lift = max(0, phase * cos(o.step)) * 0.21;
      p(ghost ? ivory : dark, x, y - 0.22, z, 0.32, 0.5, 0.35, metal ? "rock" : "ball");
      p(skin, x, 0.39 + lift, z, ghost ? 0.13 : 0.245, 0.36, ghost ? 0.14 : 0.24, metal ? "rock" : "ball");
      p(ghost ? ivory : skin, x, 0.195 + lift, z + 0.14, 0.29, 0.19, 0.4, metal ? "rock" : "ball");
      for (const i of [-1, 0, 1]) p(metal ? dark : ivory, x + i * 0.14, 0.16 + lift, z + 0.43, 0.077, 0.081, 0.15);
      if (grow >= 1) plate(edge, x + j * 0.25, 0.68 + lift, z, 0.123, 0.23, 0.23);
    }
    if (!quad) {
      p(metal ? dark : skin, j * 0.58, y, 0.47, 0.18, 0.19, 0.39, "ball", 0.49, j * 0.17);
      spike(ivory, j * 0.62, y - 0.24, 0.82, 0.12, 0.33, 2.1);
    }
  }
  const tail = sin(t * 2 + o.step * 0.45) * 0.26;
  for (let i = 0; i < 6; i++) {
    const a = 0.43 - i * 0.057;
    p(
      ghost ? ivory : metal && i % 2 ? dark : skin,
      (tail * i) / 5,
      y + i * 0.039,
      -0.68 - i * 0.3,
      a,
      a,
      0.43 - i * 0.026,
      ghost ? "rock" : "ball",
    );
    if (grow >= 2 && i % 2 === 0) spike(edge, (tail * i) / 5, y + a + i * 0.039, -0.68 - i * 0.3, 0.13, 0.43, -0.65);
  }
  switch (id) {
    case 1: {
      // Basalt frill, three ivory horns, obsidian plates and a molten tail
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.43,
          x = sin(a),
          h = cos(a);
        plate(dark, x * 0.88, y + 0.66 + h * 0.84, 0.64, 0.41, 0.42, 0.26);
        plate(i % 2 ? edge : skin, x * 0.92, y + 0.66 + h * 0.86, 0.82, 0.25, 0.29, 0.15);
        spike(gem, x * 1.17, y + 0.66 + h * 1.19, 0.67, 0.155, 0.53, 0, -a);
      }
      head(0, y + 0.34, 1.22, 0.92, skin, dark, 0.55);
      for (const j of sides) {
        spike(ivory, j * 0.395, y + 1.05, 1.97, 0.176, 1.22, 0.93, -j * 0.15);
        for (let k = 0; k < 3; k++) {
          plate(dark, j * 0.43, y + 0.47, -0.28 - k * 0.41, 0.41, 0.34, 0.33);
          plate(edge, j * 0.48, y + 0.67, -0.28 - k * 0.41, 0.25, 0.17, 0.22);
        }
      }
      spike(edge, 0, y + 0.78, 2.05, 0.16, 0.63, 0.54);
      plate(dark, tail, y + 0.2, -2.14, 0.42, 0.38, 0.43);
      spike(edge, tail, y + 0.54, -2.21, 0.25, 0.66, -0.48);
      break;
    }
    case 2: {
      // Frost ankylosaur
      head(0, y + 0.06, 1.29, 0.82);
      p(dark, 0, y + 0.23, -0.17, 0.98, 0.69, 1.22);
      for (let i = -1; i <= 1; i++)
        for (let k = -1; k <= 1; k++) {
          let h = y + 0.91 - 0.21 * Math.abs(i) - 0.12 * Math.abs(k);
          plate(edge, i * 0.59, h - 0.22, k * 0.66 - 0.14, 0.42, 0.31, 0.49);
          plate(i === 0 ? white : skin, i * 0.71, h + 0.13, k * 0.66 - 0.14, 0.25, 0.56 - i * i * 0.12, 0.25, -0.28, -i * 0.58);
        }
      for (const j of sides) {
        for (let i = 0; i < 3; i++) spike(gem, j * 1.03, y + 0.29, 0.5 - i * 0.66, 0.21, 0.75, 0, -j * 1.27);
        spike(edge, j * 0.64, y + 0.35, 1.08, 0.16, 0.7, -0.55, -j * 0.96);
      }
      plate(gem, tail, y + 0.22, -2.19, 0.7, 0.39, 0.45);
      for (const j of [-1, 0, 1]) plate(white, tail + j * 0.41, y + 0.37, -2.24, 0.27, 0.25, 0.36);
      break;
    }
    case 3: {
      // Canopy sauropod
      for (let i = 0; i < 6; i++) p(skin, 0, y + 0.17 + i * 0.31, 0.63 + i * 0.068, 0.51 - i * 0.043, 0.5, 0.46 - i * 0.026);
      head(0, y + 1.93, 1.09, 0.77, skin, dark, 0.52);
      for (const j of sides) {
        for (let i = 0; i < 3; i++) {
          plate(
            i === 1 ? edge : dark,
            j * (0.48 + i * 0.13),
            y + 2.35 + i * 0.09,
            0.86 - i * 0.22,
            0.19,
            0.51,
            0.17,
            -0.55,
            -j * (0.61 + i * 0.25),
          );
          plate(i % 2 ? edge : "0f9557", j * 0.66, y + 0.56 - i * 0.09, 0.15 - i * 0.43, 0.49, 0.25, 0.61, -0.3, -j * 0.4);
        }
      }
      for (const z of [-0.54, -2.13]) {
        const x = z < -1 ? tail : 0,
          h = y + (z < -1 ? 0.48 : 1.04);
        for (let i = 0; i < 7; i++) p("ff694f", x + sin(i * 0.898) * 0.3, h, z + cos(i * 0.898) * 0.3, 0.24, 0.14, 0.24);
        orb(gold, x, h + 0.13, z, 0.25);
      }
      break;
    }
    case 4: {
      // Lunar wyvern
      head(0, y + 0.6, 0.75, 1);
      for (const j of sides) {
        spike(edge, j * 0.55, y + 1.31, 0.39, 0.19, 1.34, -0.67, -j * 0.39);
        for (let i = 0; i < 6; i++) {
          const x = 0.64 + i * 0.26,
            h = y + 0.53 + 0.16 * i + 0.21 * flap * x,
            z = -0.41 - 0.025 * i * i;
          plate(i % 2 ? "6625bc" : "8733d6", j * x, h, z, 0.34, 0.097, 0.94 - i * 0.11, 0.17, j * 0.55);
          plate(dark, j * x, h + 0.12, z + 0.72 - i * 0.093, 0.37, 0.132, 0.17, 0.12, j * 0.55);
          if (i % 2 === 1) spike(gem, j * x, h, z - 0.81 + i * 0.095, 0.118, 0.5, -1.7);
        }
        spike(gem, j * 1.99, y + 1.54 + 0.4 * flap, -0.65, 0.134, 0.49, 0.63, -j * 0.58);
      }
      orb(gem, 0, y + 1.27, 0.84, 0.18);
      p(edge, 0, y + 1.85 + flap * 0.07, 0.3, 0.49, 0.49, 1, "ring", PI / 2);
      break;
    }
    case 5: {
      // Blossom bird with a fan of long, eye-speckled feathers
      head(0, y + 0.68, 0.83, 0.89, skin, dark, 0.42);
      spike(gold, 0, y + 0.66, 1.76, 0.32, 0.59, PI / 2);
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.32,
          dx = sin(a),
          dy = cos(a),
          h = y + 0.24 + dy * 1.26;
        plate(i % 2 ? edge : skin, dx * 1.35, h, -1.37, 0.32, 1.07, 0.23, -0.46, -a);
        orb(dark, dx * 1.98, h + dy * 0.57, -1.43, 0.203);
        orb(gem, dx * 1.98, h + dy * 0.61, -1.31, 0.132);
      }
      for (let i = 0; i < 6; i++) orb(edge, 0.51 * cos((i * PI) / 3), y + 1.16 + 0.42 * sin((i * PI) / 3), 0.65, 0.26);
      orb(gem, 0, y + 1.33, 0.92, 0.19);
      for (const j of sides)
        for (let k = 0; k < 3; k++)
          plate(k === 1 ? white : skin, j * (0.72 + 0.17 * k), y + 0.24 + 0.13 * k * flap, -0.28 * k, 0.22, 0.21, 0.7, -0.31, -j * 0.47);
      break;
    }
    case 6: {
      // Hornet mech, hex armor, cyan visor and twin shoulder turbines
      const glow = "53fffa";
      plate(skin, 0, y + 0.68, 0.72, 0.94, 0.75, 0.9);
      plate(dark, 0, y + 0.59, 1.28, 0.8, 0.42, 0.49);
      p(dark, 0, y + 0.28, 1.21, 1.16, 0.33, 0.79, "box");
      plate(skin, 0, y + 0.55, 1.51, 0.59, 0.24, 0.46);
      for (const j of sides) {
        plate(glow, j * 0.48, y + 0.72, 1.34, 0.33, 0.13, 0.29, 0.12, j * 0.3);
        spike(dark, j * 0.76, y + 1.24, 0.57, 0.15, 0.93, -0.62, -j * 0.38);
        plate(skin, j * 0.99, y + 0.26, -0.33, 0.55, 0.57, 0.98);
        for (const z of [-1.12, 0.41]) {
          p(dark, j * 0.99, y + 0.28, z, 0.39, 0.39, 0.39, "tube", PI / 2);
          p(glow, j * 0.99, y + 0.28, z + Math.sign(z) * 0.209, 0.265, 0.06, 0.265, "tube", PI / 2);
        }
        plate(dark, j * 0.99, y + 0.78, -0.29, 0.19, 0.09, 0.55);
        for (let i = 0; i < 3; i++) p(glow, j * 0.99, y + 0.88, -0.08 - i * 0.2, 0.21, 0.03, 0.063, "box");
        spike(white, j * 0.43, y + 0.21, 1.61, 0.12, 0.43, PI);
      }
      spike(dark, tail, y + 0.2, -2.39, 0.19, 0.75, -PI / 2);
      break;
    }
    case 7: {
      // Sail-backed river hunter
      head(0, y + 0.53, 0.8, 0.92, skin, dark, 1.05);
      for (let i = 0; i < 8; i++) {
        let h = 0.5 + sin(i * 0.46) * 0.98;
        plate(i % 2 ? edge : "108acb", 0, y + 0.38 + h * 0.44, 0.23 - i * 0.28, 0.154, h * 0.64, 0.32, -0.21);
        orb(gem, 0, y + 0.38 + h * 1.04, 0.16 - i * 0.28, 0.115);
      }
      for (const j of sides) {
        for (let i = 0; i < 3; i++) plate(i === 1 ? gem : edge, j * 0.75, y + 0.57, 0.61 - i * 0.19, 0.12, 0.45, 0.16, -0.64, -j * 0.95);
        plate(dark, j * 0.94, y + 0.08, -0.32, 0.54, 0.127, 0.65, -0.33, j * 0.14);
        plate(edge, j * 1.3, y + 0.12, -0.64, 0.32, 0.11, 0.52, -0.2, j * 0.2);
        plate(edge, tail + j * 0.4, y + 0.28, -2.22, 0.55, 0.105, 0.29, 0.44, j * 0.44);
      }
      break;
    }
    case 8: {
      // Bone guardian with a floating soul inside an open rib cage
      head(0, y + 0.35, 1.17, 0.97, ivory, dark, 0.72);
      p(dark, 0, y + 0.19, -0.17, 0.31, 0.23, 1.22);
      orb(gem, 0, y + 0.4, -0.23, 0.43 + 0.05 * flap);
      for (let i = 0; i < 5; i++) {
        const z = 0.49 - i * 0.356;
        plate(ivory, 0, y + 0.68, z, 0.25, 0.23, 0.21);
        for (const j of sides) {
          plate(ivory, j * 0.49, y + 0.49, z, 0.55, 0.13, 0.115, 0, -j * 0.5);
          plate(ivory, j * 0.8, y + 0.06, z, 0.13, 0.47, 0.12, 0, -j * 0.22);
        }
        spike(edge, 0, y + 1.03, z, 0.14, 0.56, -0.52);
      }
      for (const j of sides) {
        spike(ivory, j * 0.46, y - 0.05, 1.97, 0.13, 0.66, PI + 0.17);
        for (let i = 0; i < 6; i++)
          orb(i < 4 ? dark : edge, j * (0.58 + 0.42 * sin(i * 0.54)), y + 0.69 + 0.16 * i, 0.93 - 0.09 * i, 0.265 - 0.024 * i);
        orb(gem, j * 1.2, y + 0.97 + 0.11 * flap, -0.28, 0.18);
        spike(gem, j * 1.2, y + 1.14 + 0.11 * flap, -0.28, 0.16, 0.4, -0.34);
      }
      break;
    }
    case 9: {
      // Three independently moving heads
      for (const j of [-1, 0, 1]) {
        const h = y + 1.19 - 0.53 * j * j + 0.1 * sin(t * 3 + j * 2),
          x = j * 1.04,
          z = 0.89 - 0.26 * j * j + 0.08 * cos(t * 3 + j);
        for (let k = 1; k <= 3; k++) p(k === 2 ? edge : skin, (x * k) / 3, y + ((h - y) * k) / 3, (z * k) / 3, 0.38, 0.43, 0.38);
        head(x, h, z, j ? 0.72 : 0.85, skin, "ff5326", 0.61);
        for (const side of sides) spike(edge, x + side * 0.36, h + 0.52, z - 0.18, 0.14, 0.83, -0.69, -side * 0.41);
        for (let i = 0; i < 4; i++) plate(i % 2 ? edge : dark, j * 0.51, y + 0.52 - 0.06 * i, -0.41 - i * 0.36, 0.32, 0.31, 0.31);
      }
      for (let i = 0; i < 4; i++)
        spike(i % 2 ? gold : edge, tail + 0.1 * sin(t * 5 + i), y + 0.48 + i * 0.16, -2.11, 0.31 - i * 0.062, 0.79, -0.54);
      break;
    }
    case 10: {
      // Double row of iridescent stegosaur plates
      head(0, y - 0.02, 1.35, 0.72, skin, dark, 0.67);
      p(dark, 0, y + 0.27, -0.23, 0.84, 0.72, 1.19);
      const prism = ["ff73b7", "ffd052", "79ff92", "27f4ff", "7682ff", "ee7aff"];
      for (let i = 0; i < 6; i++)
        for (const j of sides) {
          const h = 0.38 + 0.55 * sin(0.65 * i),
            z = 0.67 - 0.44 * i;
          plate(prism[i], j * 0.37, y + 0.52 + h * 0.53, z, 0.234, h, 0.37, -0.28, -j * 0.46);
          plate(white, j * 0.56, y + 0.57 + h * 0.83, z, 0.07, h * 0.37, 0.12, -0.28, -j * 0.46);
        }
      for (const j of sides) {
        spike(gem, tail + j * 0.41, y + 0.37, -2.2, 0.14, 0.92, -0.55, -j * 0.94);
        spike(edge, j * 0.48, y + 0.57, 1.03, 0.15, 0.62, -0.51, -j * 0.52);
      }
      break;
    }
    case 11: {
      // Solar monarch: sun disc, radial mane, ruby crown and gilded wings
      head(0, y + 0.69, 0.88, 1.05, skin, "a54118", 0.58);
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8;
        plate(i % 2 ? "ff8228" : gold, 1.01 * sin(a), y + 0.68 + 1.02 * cos(a), 0.34, 0.26, 0.56, 0.19, 0, -a);
        orb(i % 2 ? gem : ivory, 1.31 * sin(a), y + 0.68 + 1.31 * cos(a), 0.4, 0.084);
      }
      p(gold, 0, y + 1.26, 0.92, 0.72, 0.23, 0.54, "tube");
      for (const j of [-1, 0, 1]) {
        spike(gold, j * 0.44, y + 1.63, 0.93, 0.24, 0.84 - 0.21 * j * j, 0, -j * 0.32);
        orb(gem, j * 0.51, y + 1.92 - 0.1 * j * j, 0.95, 0.111);
      }
      for (const j of sides)
        for (let i = 0; i < 5; i++) {
          let x = j * (0.68 + 0.304 * i),
            h = y + 0.51 + i * 0.13 + 0.11 * i * flap;
          plate(i === 4 ? gold : ivory, x, h, -0.83, 0.295, 0.13, 1.03 - 0.09 * i, 0.24, j * 0.42);
          plate(gold, x, h + 0.13, -0.32, 0.31, 0.14, 0.32, 0.18, j * 0.42);
        }
      break;
    }
  }
  // Evolved forms retain the identifying silhouette as they gain ornaments.
  for (const j of sides) {
    if (grow >= 3) plate(gem, j * 0.7, y + 0.27, 0.31, 0.16, 0.21, 0.26);
    if (grow >= 4) spike(edge, j * 0.86, y + 0.42, -0.49, 0.18, 0.84, -0.61, -j * 0.89);
    if (grow >= 5)
      for (let i = 0; i < 3; i++)
        plate(i === 1 ? gem : edge, tail + j * (0.24 + i * 0.15), y + 0.29, -1.7 - i * 0.23, 0.21, 0.13, 0.47, 0.22, j * 0.34);
  }
  if (grow === 6) p(gold, 0, 2.95 + 0.13 * flap, 0, 0.81, 0.81, 1, "ring", PI / 2);
}
