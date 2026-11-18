import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// The review uses Astro's existing image encoder. All geometry and light are baked at build time.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('astro'))('sharp');
const palettes = [
  ['#7da7ff', '#355bff'],
  ['#62dcb3', '#0caf74'],
  ['#c19aff', '#9852ed'],
  ['#ff8879', '#ec374e'],
  ['#ff8bcb', '#e93c93'],
  ['#7ae1e8', '#009db9'],
  ['#efc378', '#de952e'],
  ['#ff9b72', '#ff5529'],
] as const;
const families = [
  'fins',
  'ribbon',
  'lens',
  'split',
  'coil',
  'layers',
  'rotor',
  'frame',
] as const;
const materials = ['anodized', 'polished', 'satin'] as const;
export const sampleIds = ['p-018', 'p-019', 'p-020'];
const hash = (id: string) =>
  Array.from(id).reduce(
    (n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
export const profileFor = (id: string) => {
  const seed = hash(id);
  const serial = /^p-(\d+)$/.exec(id);
  const slot = serial ? Math.max(0, Number(serial[1]) - 10) : seed;
  const family = families[slot % families.length]!;
  const wheel =
    (slot + Math.floor(slot / families.length) * 3) % palettes.length;
  const palette = palettes[wheel]!;
  return {
    family,
    accent: palette[0],
    pigment: palette[1],
    finish: materials[seed % materials.length]!,
    turn: ((seed % 33) - 16) / 100,
    pitch: ((seed >>> 8) % 18) / 100,
    seed,
  };
};
type Profile = ReturnType<typeof profileFor>;
const box = (
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  c: number,
  bevel: number,
) => {
  const u = Math.abs(x) - a + bevel,
    v = Math.abs(y) - b + bevel,
    w = Math.abs(z) - c + bevel;
  return (
    Math.hypot(Math.max(0, u), Math.max(0, v), Math.max(0, w)) +
    Math.min(Math.max(u, v, w), 0) -
    bevel
  );
};
const collar = (
  radius: number,
  z: number,
  outer: number,
  inner: number,
  half: number,
  bevel: number,
) => {
  const a =
      Math.abs(radius - (outer + inner) / 2) - (outer - inner) / 2 + bevel,
    b = Math.abs(z) - half + bevel;
  return (
    Math.hypot(Math.max(0, a), Math.max(0, b)) +
    Math.min(Math.max(a, b), 0) -
    bevel
  );
};
const geometry = (
  family: Profile['family'],
  x: number,
  y: number,
  z: number,
) => {
  switch (family) {
    case 'frame':
      return Math.max(
        box(x, y, z, 0.79, 0.78, 0.28, 0.13),
        -box(x, y, z, 0.465, 0.456, 0.67, 0.085),
        -box(x, y, z - 0.32, 0.499, 0.49, 0.11, 0.08),
      );
    case 'fins': {
      let distance = 1.8;
      for (let i = -1; i <= 1; i++)
        distance = Math.min(
          distance,
          box(
            x - i * 0.37,
            y - i * 0.085,
            z - i * 0.06,
            0.135,
            0.65,
            0.51,
            0.048,
          ),
        );
      return distance;
    }
    case 'lens': {
      const radius = Math.hypot(x, y);
      return Math.min(
        collar(radius, z + 0.16, 0.83, 0.47, 0.12, 0.064),
        collar(radius, z - 0.055, 0.75, 0.45, 0.096, 0.043),
        collar(radius, z - 0.24, 0.63, 0.405, 0.11, 0.056),
      );
    }
    case 'ribbon': {
      const angle = Math.atan2(y, x),
        tube = Math.hypot(x, y) - 0.6;
      const phase = angle * 1.5 + 0.55,
        c = Math.cos(phase),
        s = Math.sin(phase);
      return (
        Math.hypot(
          Math.max(Math.abs(tube * c + z * s) - 0.195, 0),
          Math.max(Math.abs(z * c - tube * s) - 0.06, 0),
        ) - 0.055
      );
    }
    case 'split': {
      const offset = x < 0 ? -0.11 : 0.11;
      return Math.max(
        Math.abs(x) < 0.14 ? 0.14 - Math.abs(x) : -1,
        box(x, y - offset, z - offset, 0.83, 0.53, 0.42, 0.13),
        -box(x, y - offset, z - offset, 0.46, 0.24, 0.68, 0.065),
      );
    }
    case 'coil': {
      const theta = Math.atan2(y, x),
        r = Math.hypot(x, y),
        phase = theta + 0.38;
      return (
        Math.hypot(
          r - (0.59 + 0.115 * Math.cos(3 * phase)),
          z - 0.18 * Math.sin(3 * phase),
        ) - 0.185
      );
    }
    case 'layers': {
      let distance = 2;
      for (let i = -1; i <= 1; i++) {
        const angle = i * 0.15,
          c = Math.cos(angle),
          s = Math.sin(angle);
        distance = Math.min(
          distance,
          Math.max(
            box(
              x * c + y * s,
              y * c - x * s,
              z - i * 0.26,
              0.66,
              0.65,
              0.095,
              0.082,
            ),
            -box(
              x * c + y * s,
              y * c - x * s,
              z - i * 0.26,
              0.29,
              0.28,
              0.44,
              0.07,
            ),
          ),
        );
      }
      return distance;
    }
    case 'rotor': {
      const theta = Math.atan2(y, x),
        r = Math.hypot(x, y);
      return collar(
        r,
        z,
        0.71 + 0.055 * Math.cos(16 * theta),
        0.335,
        0.3,
        0.08,
      );
    }
  }
};
const direction = (x: number, y: number, z: number) => {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length] as const;
};
const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const strip = (
  x: number,
  y: number,
  z: number,
  cx: number,
  cy: number,
  cz: number,
  width: number,
  height: number,
) => {
  const dx = x - cx,
    dy = y - cy,
    dz = z - cz;
  return Math.exp(-((dx * dx + dz * dz) / width + (dy * dy) / height));
};
export const renderObject = async (
  profile: Profile,
): Promise<Uint8Array<ArrayBuffer>> => {
  const side = 256,
    pixels = Buffer.alloc(side * side * 4),
    pigment = rgb(profile.pigment);
  const yaw = -0.48 + profile.turn,
    pitch = 0.48 + profile.pitch,
    roll = -0.24 + profile.turn * 0.6;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cx = Math.cos(pitch),
    sx = Math.sin(pitch),
    cz = Math.cos(roll),
    sz = Math.sin(roll);
  const surface = (x: number, y: number, z: number) => {
    const u = x * cz + y * sz,
      v = y * cz - x * sz,
      w = v * cx + z * sx;
    const d = z * cx - v * sx;
    return geometry(profile.family, u * cy - d * sy, w, u * sy + d * cy);
  };
  const gloss =
    profile.finish === 'polished'
      ? 1.15
      : profile.finish === 'satin'
        ? 0.83
        : 1;
  const key = direction(-0.46, 0.76, 0.53),
    fill = direction(0.8, 0.12, 0.59);
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++) {
      const x = ((col + 0.5 - side / 2) * 2.22) / side,
        y = ((side / 2 - row - 0.5) * 2.22) / side;
      let z = 1.65,
        hit = false;
      for (let i = 0; i < 76 && z > -1.45; i++) {
        const distance = surface(x, y, z);
        if (distance < 0.0019) {
          hit = true;
          break;
        }
        z -= Math.max(0.001, distance * 0.79);
      }
      if (!hit) continue;
      const e = 0.0018;
      const [nx, ny, nz] = direction(
        surface(x + e, y, z) - surface(x - e, y, z),
        surface(x, y + e, z) - surface(x, y - e, z),
        surface(x, y, z + e) - surface(x, y, z - e),
      );
      const rx = 2 * nz * nx + x * 0.23,
        ry = 2 * nz * ny + y * 0.21,
        rz = 2 * nz * nz - 1 + z * 0.09;
      const lit = Math.max(0, nx * key[0] + ny * key[1] + nz * key[2]),
        bounce = Math.max(0, nx * fill[0] + ny * fill[1] + nz * fill[2]);
      const top = strip(rx, ry, rz, -0.28, 0.91, 0.26, 0.43, 0.045),
        soft = strip(rx, ry, rz, -0.64, 0.52, 0.52, 0.29, 0.155);
      const edge = strip(rx, ry, rz, 0.82, 0.16, 0.51, 0.038, 0.72),
        kick = strip(rx, ry, rz, -0.77, -0.32, -0.44, 0.085, 0.24);
      const streak =
        Math.exp(-Math.pow((rx * 0.62 + ry * 0.77 - 0.49) / 0.075, 2)) *
        Math.max(0, rz + 0.16);
      const fresnel = Math.pow(1 - Math.max(0, nz), 2.6);
      let occlusion = 0;
      for (const h of [0.07, 0.19, 0.39])
        occlusion +=
          Math.max(0, h - surface(x + nx * h, y + ny * h, z + nz * h)) /
          (h + 0.06);
      const ambient = Math.max(0.56, 1 - 0.23 * occlusion),
        grain = Math.sin(col * 177.19 + row * 13.9) * 0.007;
      const idx = 4 * (row * side + col);
      for (let k = 0; k < 3; k++) {
        const tint = pigment[k]!;
        const color =
          (tint *
            (0.16 + 0.63 * lit + 0.25 * bounce + 0.5 * soft + 0.53 * edge) +
            (0.042 + 0.1 * lit + 0.12 * fresnel) +
            gloss *
              (0.86 * top + 0.49 * edge + 0.4 * kick + 0.3 * streak) *
              (0.37 + 0.63 * tint)) *
            ambient +
          grain;
        pixels[idx + k] = Math.round(255 * Math.max(0, Math.min(1, color)));
      }
      pixels[idx + 3] = 255;
    }
  return sharp(pixels, { raw: { width: side, height: side, channels: 4 } })
    .resize(180, 180)
    .webp({ quality: 91, alphaQuality: 96, effort: 5 })
    .toBuffer();
};
export const buildMaterials = async (output: string, ids: string[]) => {
  await mkdir(join(output, 'materials'), { recursive: true });
  const entries = await Promise.all(
    [...new Set(ids)].map(async (id) => {
      const profile = profileFor(id),
        src = 'materials/' + encodeURIComponent(id) + '.webp';
      await writeFile(join(output, src), await renderObject(profile));
      return [id, { ...profile, src }] as const;
    }),
  );
  const manifest = Object.fromEntries(entries);
  await writeFile(
    join(output, 'materials/manifest.json'),
    JSON.stringify(manifest, null, 2),
  );
  return manifest;
};
