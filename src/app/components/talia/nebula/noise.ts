/*
 * Bruit simplex 3D d'Ashima Arts (MIT), transcrit du shader de la nébuleuse
 * Talia : mêmes gradients, même permutation, donc la même ondulation.
 * Porté depuis le design system Talia (ia-chat-spvie).
 */

const mod289 = (x: number) => x - Math.floor(x * (1 / 289)) * 289;
const permute = (x: number) => mod289((x * 34 + 1) * x);
const taylorInvSqrt = (r: number) => 1.79284291400159 - 0.85373472095314 * r;

const NS_X = 2 / 7;
const NS_Y = 0.5 / 7 - 1;
const NS_Z = 1 / 7;

/* La permutation ne produit que 289 gradients. Les calculer une fois évite de
   refaire les mêmes planchers et normalisations pour les 20 800 sommets
   évalués à chaque image (2 600 points × 2 bruits × 4). */
const gradients = Float64Array.from({ length: 289 * 4 }, (_, index) => {
  const p = Math.floor(index / 4);
  const j = p - 49 * Math.floor(p * NS_Z * NS_Z);
  const xi = Math.floor(j * NS_Z);
  const yi = Math.floor(j - 7 * xi);
  const gx0 = xi * NS_X + NS_Y;
  const gy0 = yi * NS_X + NS_Y;
  const h = 1 - Math.abs(gx0) - Math.abs(gy0);
  const sh = h <= 0 ? -1 : 0;
  const gx = gx0 + (Math.floor(gx0) * 2 + 1) * sh;
  const gy = gy0 + (Math.floor(gy0) * 2 + 1) * sh;
  return [gx, gy, h, taylorInvSqrt(gx * gx + gy * gy + h * h)][index % 4];
});

/** Contribution d'un sommet du simplexe. */
function corner(p: number, x: number, y: number, z: number): number {
  let m = 0.6 - (x * x + y * y + z * z);
  if (m <= 0) return 0;
  const offset = p * 4;
  const gx = gradients[offset];
  const gy = gradients[offset + 1];
  const h = gradients[offset + 2];
  const norm = gradients[offset + 3];
  m *= m;
  return m * m * norm * (gx * x + gy * y + h * z);
}

/** snoise(v) du shader, dans [-1, 1]. */
export function snoise(vx: number, vy: number, vz: number): number {
  const s = (vx + vy + vz) / 3;
  const ix = Math.floor(vx + s);
  const iy = Math.floor(vy + s);
  const iz = Math.floor(vz + s);
  const t = (ix + iy + iz) / 6;
  const x0 = vx - ix + t;
  const y0 = vy - iy + t;
  const z0 = vz - iz + t;
  const gx = x0 >= y0 ? 1 : 0;
  const gy = y0 >= z0 ? 1 : 0;
  const gz = z0 >= x0 ? 1 : 0;
  const i1x = Math.min(gx, 1 - gz);
  const i1y = Math.min(gy, 1 - gx);
  const i1z = Math.min(gz, 1 - gy);
  const i2x = Math.max(gx, 1 - gz);
  const i2y = Math.max(gy, 1 - gx);
  const i2z = Math.max(gz, 1 - gy);
  const mx = mod289(ix);
  const my = mod289(iy);
  const mz = mod289(iz);
  const perm = (ox: number, oy: number, oz: number) =>
    permute(permute(permute(mz + oz) + my + oy) + mx + ox);
  return (
    42 *
    (corner(perm(0, 0, 0), x0, y0, z0) +
      corner(
        perm(i1x, i1y, i1z),
        x0 - i1x + 1 / 6,
        y0 - i1y + 1 / 6,
        z0 - i1z + 1 / 6,
      ) +
      corner(
        perm(i2x, i2y, i2z),
        x0 - i2x + 1 / 3,
        y0 - i2y + 1 / 3,
        z0 - i2z + 1 / 3,
      ) +
      corner(perm(1, 1, 1), x0 - 0.5, y0 - 0.5, z0 - 0.5))
  );
}
