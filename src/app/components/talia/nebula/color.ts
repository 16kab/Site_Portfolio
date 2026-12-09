/* Couleurs de la nébuleuse. Porté depuis le design system Talia. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseHex(hex: string): Rgb {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) throw new Error(`Couleur hexadécimale invalide : ${hex}`);
  const n = parseInt(match[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function toHex({ r, g, b }: Rgb): string {
  const part = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

/** M24 : interpolation sRGB canal par canal, de la palette affichée vers la cible. */
export function mixPalette(
  from: readonly string[],
  to: readonly string[],
  k: number,
): string[] {
  return to.map((target, i) => {
    const a = parseHex(from[i] ?? target);
    const b = parseHex(target);
    return toHex({
      r: a.r + (b.r - a.r) * k,
      g: a.g + (b.g - a.g) * k,
      b: a.b + (b.b - a.b) * k,
    });
  });
}
