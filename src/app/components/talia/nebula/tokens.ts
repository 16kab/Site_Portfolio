/*
 * Jetons de la nébuleuse Talia, porté depuis le design system Talia
 * (ia-chat-spvie) : ambiances de BU, courbes d'animation, états de mouvement.
 * Valeurs validées au labo d'animations v7 — ne pas retoucher.
 */

export interface AmbianceDef {
  label: string;
  nebula: readonly [string, string, string, string];
  accent: string;
}

/** Les 10 ambiances de BU. Chacune redonne sa couleur à la même nébuleuse. */
export const AMBIANCES = {
  iris: {
    label: 'Iris',
    nebula: ['#FF8FAB', '#8EC5FF', '#9BF6C9', '#C3A6FF'],
    accent: '#7C5CFF',
  },
  aurore: {
    label: 'Aurore',
    nebula: ['#FFB38A', '#FF7A7A', '#E6A7FF', '#FFD6A5'],
    accent: '#E2603F',
  },
  ocean: {
    label: 'Océan',
    nebula: ['#5AB0FF', '#3DD6D0', '#9CC8FF', '#6E7BFF'],
    accent: '#1F7AE0',
  },
  lagon: {
    label: 'Lagon',
    nebula: ['#7CF0C9', '#3CC6B4', '#B8F5E1', '#5FB8FF'],
    accent: '#0E9F8A',
  },
  prune: {
    label: 'Prune',
    nebula: ['#D17BFF', '#FF7AC6', '#9D8CFF', '#F3B8FF'],
    accent: '#A23BD6',
  },
  ambre: {
    label: 'Ambre',
    nebula: ['#FFD27A', '#FFB04D', '#FFE6B3', '#F59E6B'],
    accent: '#C77700',
  },
  sakura: {
    label: 'Sakura',
    nebula: ['#FFB7CF', '#FFD1E0', '#F49AC1', '#C9B6FF'],
    accent: '#D64D8A',
  },
  glacier: {
    label: 'Glacier',
    nebula: ['#A9D4FF', '#7FB9EC', '#C4DEFF', '#8199F5'],
    accent: '#4C7FD9',
  },
  menthe: {
    label: 'Menthe',
    nebula: ['#8FEBAA', '#5BD08C', '#B6F2C6', '#6FD3C9'],
    accent: '#2E9E64',
  },
  crepuscule: {
    label: 'Crépuscule',
    nebula: ['#FF9E80', '#B388FF', '#FF80AB', '#7C8CFF'],
    accent: '#7A4FE0',
  },
} as const satisfies Record<string, AmbianceDef>;

export type Ambiance = keyof typeof AMBIANCES;
export const AMBIANCE_NAMES = Object.keys(AMBIANCES) as Ambiance[];

/** Écart minimal entre deux dessins : plafonne à ~60 images/s. */
export const DRAW_GAP_MS = 12;

/** Durées des animations reprises ici (annexe A de la spec Talia). */
export const M01_ENTREE = { duration: 1600, easing: 'ressortDoux' } as const;
export const M02_AVATAR = { duration: 1100, easing: 'expo' } as const;
export const M24_COULEUR = { duration: 500, easing: 'doux' } as const;

export type Easing = (t: number) => number;

/** Résolution de cubic-bezier CSS (Newton-Raphson). */
export function cubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): Easing {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      const d = slopeX(t);
      if (Math.abs(err) < 1e-6 || Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    return sampleY(Math.min(1, Math.max(0, t)));
  };
}

export const EASE = {
  expo: cubicBezier(0.16, 1, 0.3, 1),
  doux: cubicBezier(0.22, 0.61, 0.36, 1),
  standard: cubicBezier(0.4, 0, 0.2, 1),
} as const;

/* Le ressort doux de Talia est une courbe `linear()` CSS à 14 points. Elle
   dépasse légèrement 1 (le rebond) : indispensable à M01, c'est ce qui fait
   que la nébuleuse « arrive » au lieu de simplement s'arrêter. */
const RESSORT: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.006, 0.014],
  [0.025, 0.028],
  [0.101, 0.061],
  [0.539, 0.189],
  [0.721, 0.253],
  [0.849, 0.315],
  [0.937, 0.381],
  [0.968, 0.418],
  [0.991, 0.457],
  [1.006, 0.501],
  [1.015, 0.55],
  [1.017, 0.639],
  [1.001, 1],
];

export const ressortDoux: Easing = (x) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  for (let i = 1; i < RESSORT.length; i++) {
    const [va, pa] = RESSORT[i - 1];
    const [vb, pb] = RESSORT[i];
    if (x <= pb) {
      const span = pb - pa || 1;
      return va + ((vb - va) * (x - pa)) / span;
    }
  }
  return 1;
};
