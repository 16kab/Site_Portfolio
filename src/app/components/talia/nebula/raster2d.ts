import { parseHex } from './color';
import { snoise } from './noise';

/**
 * Rendu Canvas 2D de la nébuleuse : transcription en JS des shaders
 * VERT_STAGE / FRAG_STAGE de Talia. Chaque particule est rastérisée à la main
 * dans une image RGBA, pixel physique par pixel physique : même taille de
 * point, même disque adouci, même couleur et même mélange (source-over
 * prémultiplié) que le rendu WebGL, anticrénelage 4× compris.
 * Porté depuis le design system Talia (ia-chat-spvie).
 */

export interface Geometry2D {
  /** Points de la sphère unité, qui servent aussi de normales. */
  positions: Float32Array;
  /** Taille, ordre de condensation et seuil de densité de chaque particule. */
  rnd: Float32Array;
  /** Départ dispersé de M01 (px CSS, centre de l'hôte = 0). */
  scatter: Float32Array;
}

export interface Frame2D {
  width: number;
  height: number;
  dpr: number;
  /** Centre (px CSS, centre du canvas = 0, y vers le haut) et rayon. */
  cx: number;
  cy: number;
  radius: number;
  time: number;
  amp: number;
  freq: number;
  /** Matrice de rotation 3 × 3, par lignes. */
  rot: ArrayLike<number>;
  gather: number;
  density: number;
  pointPx: number;
  vivid: number;
  /** Quatre couleurs de la palette, r, g, b dans [0, 1]. */
  colors: ArrayLike<number>;
}

export interface PixelRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Échantillons de l'anticrénelage 4× standard. */
const SAMPLES = [0.375, 0.125, 0.875, 0.375, 0.125, 0.625, 0.625, 0.875];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Palette (hex) → 12 composantes dans [0, 1]. */
export function paletteComponents(
  colors: readonly string[],
  fallback: readonly string[],
): Float32Array {
  const out = new Float32Array(12);
  for (let i = 0; i < 4; i++) {
    const c = parseHex(colors[i] ?? fallback[i]);
    out[i * 3] = c.r / 255;
    out[i * 3 + 1] = c.g / 255;
    out[i * 3 + 2] = c.b / 255;
  }
  return out;
}

/** Rotation d'Euler (ordre XYZ, z = 0) de three.js, par lignes. */
export function rotationXY(
  x: number,
  y: number,
  out: Float64Array = new Float64Array(9),
): Float64Array {
  const a = Math.cos(x);
  const b = Math.sin(x);
  const c = Math.cos(y);
  const d = Math.sin(y);
  out[0] = c;
  out[1] = 0;
  out[2] = d;
  out[3] = b * d;
  out[4] = a;
  out[5] = -b * c;
  out[6] = -a * d;
  out[7] = b;
  out[8] = a * c;
  return out;
}

/** Efface un rectangle de l'image (stride = largeur de l'image). */
export function clearRect(
  data: Uint8ClampedArray,
  stride: number,
  r: PixelRect,
): void {
  for (let y = r.y0; y < r.y1; y++)
    data.fill(0, (y * stride + r.x0) * 4, (y * stride + r.x1) * 4);
}

/**
 * Dessine toutes les particules dans `data` (RGBA, déjà effacée) et renvoie le
 * rectangle touché, ou null si rien n'est visible.
 */
export function rasterize(
  data: Uint8ClampedArray,
  geo: Geometry2D,
  f: Frame2D,
): PixelRect | null {
  const { positions, rnd, scatter } = geo;
  const { width: W, height: H, dpr, rot, colors: C, vivid } = f;
  const cssW = W / dpr;
  const cssH = H / dpr;
  const t = f.time;
  const f1 = f.freq;
  const f2 = f.freq * 2.3;
  const o1 = t * 0.35;
  const o2 = -t * 0.5;
  const gamma = 1.5 + 0.6 * vivid;
  const sat = 1 + 0.35 * vivid;
  const boost = 1 + 0.25 * vivid;
  let x0 = W;
  let y0 = H;
  let x1 = 0;
  let y1 = 0;
  const count = rnd.length;
  for (let i = 0; i < count; i++) {
    const rand = rnd[i];
    const visible = 1 - smoothstep(f.density - 0.03, f.density, rand);
    if (visible <= 0) continue;
    const nx = positions[i * 3];
    const ny = positions[i * 3 + 1];
    const nz = positions[i * 3 + 2];
    const disp =
      snoise(nx * f1 + o1, ny * f1 + o1, nz * f1 + o1) * f.amp +
      snoise(nx * f2 + o2, ny * f2 + o2, nz * f2 + o2) * f.amp * 0.35;
    const rx = rot[0] * nx + rot[1] * ny + rot[2] * nz;
    const ry = rot[3] * nx + rot[4] * ny + rot[5] * nz;
    const rz = rot[6] * nx + rot[7] * ny + rot[8] * nz;
    const k = (1 + disp) * f.radius;
    let X = f.cx + rx * k;
    let Y = f.cy + ry * k;
    const p = clamp01(f.gather * 1.6 - rand * 0.6);
    const e = 1 - (1 - p) * (1 - p) * (1 - p);
    if (e < 1) {
      const dx = scatter[i * 3] + Math.sin(t * 0.7 + rand * 6.28) * 6;
      const dy = scatter[i * 3 + 1] + Math.cos(t * 0.6 + rand * 5.1) * 6;
      X = dx + (X - dx) * e;
      Y = dy + (Y - dy) * e;
    }
    const alpha = (0.12 + 0.88 * e) * visible;
    const size = f.pointPx * dpr * (0.7 + 0.6 * rand);
    const half = size / 2;
    const px = (X + cssW / 2) * dpr;
    const py = (cssH / 2 - Y) * dpr;
    const ax = Math.max(0, Math.floor(px - half));
    const bx = Math.min(W, Math.ceil(px + half));
    const ay = Math.max(0, Math.floor(py - half));
    const by = Math.min(H, Math.ceil(py + half));
    if (ax >= bx || ay >= by) continue;

    /* Couleur (nebColor du shader). */
    const s = rx * 0.5 + 0.5;
    const tt = ry * 0.5 + 0.5;
    const facing = rz > 0 ? rz : 0;
    const tint = smoothstep(-0.2, 0.3, disp) * 0.35;
    let r = 0;
    let g = 0;
    let b = 0;
    for (let c = 0; c < 3; c++) {
      const top = C[c] + (C[3 + c] - C[c]) * s;
      const bottom = C[6 + c] + (C[9 + c] - C[6 + c]) * s;
      let v = top + (bottom - top) * tt;
      v += (C[3 + c] - v) * tint;
      v = v ** gamma;
      if (c === 0) r = v;
      else if (c === 1) g = v;
      else b = v;
    }
    const grey = (r + g + b) * 0.333;
    const lift = (1 - facing) * 0.12;
    r = clamp01(grey + (r - grey) * sat + lift) * 255;
    g = clamp01(grey + (g - grey) * sat + lift) * 255;
    b = clamp01(grey + (b - grey) * sat + lift) * 255;
    const shade = (0.55 + 0.45 * facing) * boost;

    for (let y = ay; y < by; y++) {
      for (let x = ax; x < bx; x++) {
        /* Fragment au centre du pixel : disque adouci, rejeté au-delà du rayon. */
        const dx = x + 0.5 - px;
        const dy = y + 0.5 - py;
        const dc = Math.sqrt(dx * dx + dy * dy) / size;
        if (dc > 0.5) continue;
        let cover = 0;
        for (let k2 = 0; k2 < 8; k2 += 2) {
          if (
            Math.abs(x + SAMPLES[k2] - px) <= half &&
            Math.abs(y + SAMPLES[k2 + 1] - py) <= half
          )
            cover++;
        }
        if (cover === 0) continue;
        const a =
          Math.min(1, smoothstep(0.5, 0.05, dc) * shade) * alpha * (cover / 4);
        if (a <= 0) continue;
        const o = (y * W + x) * 4;
        const da = data[o + 3] / 255;
        const keep = da * (1 - a);
        const oa = a + keep;
        data[o] = (r * a + data[o] * keep) / oa;
        data[o + 1] = (g * a + data[o + 1] * keep) / oa;
        data[o + 2] = (b * a + data[o + 2] * keep) / oa;
        data[o + 3] = oa * 255;
      }
    }
    if (ax < x0) x0 = ax;
    if (ay < y0) y0 = ay;
    if (bx > x1) x1 = bx;
    if (by > y1) y1 = by;
  }
  return x0 < x1 && y0 < y1 ? { x0, y0, x1, y1 } : null;
}
