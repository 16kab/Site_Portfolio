/*
 * Géométrie de la nébuleuse Talia.
 * Porté depuis le design system Talia (ia-chat-spvie), à l'identique : même
 * graine, mêmes particules, donc exactement la même nébuleuse que le produit.
 */

export type Rng = () => number;

/** Générateur pseudo-aléatoire déterministe (le rendu est reproductible). */
export function mulberry32(seed: number): Rng {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Spirale de Fibonacci (organique, sans grille visible), légèrement bruitée. */
export function fibonacciSphere(
  count: number,
  rng: Rng = Math.random,
): { positions: Float32Array; rnd: Float32Array } {
  const positions = new Float32Array(count * 3);
  const rnd = new Float32Array(count);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const theta = i * golden;
    const x = Math.cos(theta) * r + (rng() - 0.5) * 0.015;
    const z = Math.sin(theta) * r + (rng() - 0.5) * 0.015;
    const l = Math.hypot(x, y, z);
    positions[i * 3] = x / l;
    positions[i * 3 + 1] = y / l;
    positions[i * 3 + 2] = z / l;
    rnd[i] = rng();
  }
  return { positions, rnd };
}

/** Départ dispersé de la condensation (M01), en px CSS, centre = (0, 0). */
export function scatterPositions(
  count: number,
  width: number,
  height: number,
  rng: Rng = Math.random,
): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    out[i * 3] = (rng() - 0.5) * width * 1.15;
    out[i * 3 + 1] = (rng() - 0.5) * height * 1.15;
    out[i * 3 + 2] = (rng() - 0.5) * 80;
  }
  return out;
}
