import { describe, expect, it } from 'vitest';
import { mixPalette, parseHex, toHex } from './color';
import { fibonacciSphere, mulberry32, scatterPositions } from './geometry';
import { snoise } from './noise';
import { QualityGovernor } from './qualityGovernor';
import { AMBIANCE_NAMES, AMBIANCES, ressortDoux } from './tokens';

/* Le moteur est porté depuis le design system Talia. Ces tests verrouillent ce
   que le portage doit préserver : même géométrie pour une même graine, mêmes
   palettes, même courbe d'entrée, même qualité adaptative. */

describe('nébuleuse — géométrie', () => {
  it('rend la même sphère pour une même graine', () => {
    const a = fibonacciSphere(64, mulberry32(1));
    const b = fibonacciSphere(64, mulberry32(1));
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(Array.from(a.rnd)).toEqual(Array.from(b.rnd));
  });

  it('place toutes les particules sur la sphère unité', () => {
    const { positions } = fibonacciSphere(500, mulberry32(7));
    for (let i = 0; i < 500; i++) {
      const l = Math.hypot(
        positions[i * 3],
        positions[i * 3 + 1],
        positions[i * 3 + 2],
      );
      expect(l).toBeCloseTo(1, 5);
    }
  });

  it('disperse le départ de M01 dans les limites de la scène', () => {
    const s = scatterPositions(300, 1000, 600, mulberry32(3));
    for (let i = 0; i < 300; i++) {
      expect(Math.abs(s[i * 3])).toBeLessThanOrEqual((1000 * 1.15) / 2);
      expect(Math.abs(s[i * 3 + 1])).toBeLessThanOrEqual((600 * 1.15) / 2);
    }
  });
});

describe('nébuleuse — bruit', () => {
  it('reste dans [-1, 1] et varie dans l’espace', () => {
    const values = [];
    for (let i = 0; i < 50; i++) {
      const v = snoise(i * 0.37, i * 0.11, i * 0.73);
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
      values.push(v);
    }
    expect(new Set(values.map((v) => v.toFixed(4))).size).toBeGreaterThan(40);
  });

  it('est déterministe', () => {
    expect(snoise(0.3, 0.4, 0.5)).toBe(snoise(0.3, 0.4, 0.5));
  });
});

describe('nébuleuse — ambiances', () => {
  it('expose les dix ambiances, quatre couleurs hex chacune', () => {
    expect(AMBIANCE_NAMES).toHaveLength(10);
    for (const name of AMBIANCE_NAMES) {
      const a = AMBIANCES[name];
      expect(a.nebula).toHaveLength(4);
      for (const c of a.nebula) expect(c).toMatch(/^#[0-9A-F]{6}$/i);
      expect(a.accent).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('interpole une palette canal par canal (M24)', () => {
    const from = ['#000000', '#000000', '#000000', '#000000'];
    const to = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'];
    expect(mixPalette(from, to, 0)).toEqual(from.map((c) => c.toUpperCase()));
    expect(mixPalette(from, to, 1)).toEqual(to);
    expect(mixPalette(from, to, 0.5)[0]).toBe('#808080');
  });

  it('lit et réécrit une couleur hexadécimale', () => {
    expect(parseHex('#FF8FAB')).toEqual({ r: 255, g: 143, b: 171 });
    expect(toHex({ r: 255, g: 143, b: 171 })).toBe('#FF8FAB');
    expect(() => parseHex('rouge')).toThrow();
  });
});

describe('nébuleuse — entrée et qualité', () => {
  it('la courbe d’entrée part de 0, finit à 1 et dépasse (ressort)', () => {
    expect(ressortDoux(0)).toBe(0);
    expect(ressortDoux(1)).toBe(1);
    const peak = Math.max(
      ...Array.from({ length: 99 }, (_, i) => ressortDoux((i + 1) / 100)),
    );
    expect(peak).toBeGreaterThan(1);
  });

  it('descend après 60 images lentes, et pas avant', () => {
    const g = new QualityGovernor();
    for (let i = 0; i < 59; i++) expect(g.frame(0.03, 1000 + i)).toBeNull();
    expect(g.frame(0.03, 2000)).toBe(1);
  });

  it('ignore les images d’une transition connue', () => {
    const g = new QualityGovernor();
    g.quiet(0, 1000);
    for (let i = 0; i < 200; i++) expect(g.frame(0.05, i)).toBeNull();
    expect(g.level).toBe(0);
  });
});
