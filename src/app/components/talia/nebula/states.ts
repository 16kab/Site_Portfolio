/*
 * États de mouvement de la nébuleuse. Porté depuis le design system Talia
 * (ia-chat-spvie) : valeurs validées au labo v7, ne pas modifier.
 */

export type NebulaState = 'repos' | 'reflexion' | 'reponse' | 'erreur';

export interface MotionState {
  amp: number;
  freq: number;
  speed: number;
  pulse: number;
}

export const NEBULA = { count: 2600, pointPx: 1.6, vivid: 1 } as const;

/** Densité du mini-avatar : 420 particules sur 2 600 (M02 interpole jusque-là). */
export const AVATAR = {
  density: 420 / 2600,
  pointPx: 1,
  radiusFactor: 0.74,
} as const;

export const NEBULA_STATES: Record<NebulaState, MotionState> = {
  repos: { amp: 0.13, freq: 1.25, speed: 0.55, pulse: 0 },
  reflexion: { amp: 0.24, freq: 2.1, speed: 1.7, pulse: 0 },
  reponse: { amp: 0.16, freq: 1.5, speed: 1.0, pulse: 0.05 },
  erreur: { amp: 0.34, freq: 1.6, speed: 0.35, pulse: 0 },
};

/** Erreur (M26) : la nébuleuse se grise. */
export const ERROR_PALETTE = [
  '#B9B9C6',
  '#9A9AAE',
  '#D2D2DC',
  '#8C8CA0',
] as const;

export interface NebulaLook {
  vivid: number;
  pointPx: number;
}

/**
 * Rendu selon le thème affiché. Sur fond pâle la nébuleuse paraissait
 * délavée : le réglage clair a été validé séparément (Talia, 2026-10-07).
 */
export const NEBULA_LOOK: Record<'light' | 'dark', NebulaLook> = {
  dark: { vivid: NEBULA.vivid, pointPx: NEBULA.pointPx },
  light: { vivid: 1.35, pointPx: 1.75 },
};
