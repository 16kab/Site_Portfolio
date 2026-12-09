/*
 * Qualité adaptative de la nébuleuse. Porté depuis le design system Talia
 * (ia-chat-spvie), spec §7.
 */

export const QUALITY = {
  /** Image lente : au-delà de 20 ms. */
  slowDt: 0.02,
  /** Image rapide : sous 18 ms ; entre les deux on ne compte rien (hystérésis). */
  fastDt: 0.018,
  slowFrames: 60,
  /** Remontée : 120 images rapides d'affilée (environ 2 s à 60 Hz). */
  fastFrames: 120,
  /** Marge après une transition connue, le temps que tout retombe. */
  marginMs: 500,
  /** Une rechute dans les 15 s double la période rapide exigée (au plus 8 ×). */
  relapseMs: 15_000,
  maxBackoff: 8,
} as const;

export type QualityLevel = 0 | 1 | 2;

/**
 * Décide du niveau de qualité d'après les durées d'image. Descente : 60 images
 * lentes. Remontée : 120 images rapides d'affilée, un niveau à la fois, avec
 * rechute pénalisée (pas d'oscillation). Les images pendant une transition
 * connue (`quiet`) ne comptent ni dans un sens ni dans l'autre.
 */
export class QualityGovernor {
  level: QualityLevel = 0;
  private slow = 0;
  private fast = 0;
  private quietUntil = -Infinity;
  private raisedAt = -Infinity;
  private backoff = 1;

  /** Les images jusqu'à `now + durationMs + marge` ne comptent pas. */
  quiet(now: number, durationMs: number): void {
    this.quietUntil = Math.max(
      this.quietUntil,
      now + durationMs + QUALITY.marginMs,
    );
    this.slow = 0;
    this.fast = 0;
  }

  /** Renvoie le nouveau niveau s'il change, sinon null. */
  frame(dt: number, now: number): QualityLevel | null {
    if (now < this.quietUntil) return null;
    if (dt > QUALITY.slowDt) {
      this.fast = 0;
      this.slow++;
      if (this.slow >= QUALITY.slowFrames && this.level < 2) {
        this.slow = 0;
        if (now - this.raisedAt < QUALITY.relapseMs)
          this.backoff = Math.min(this.backoff * 2, QUALITY.maxBackoff);
        this.level = (this.level + 1) as QualityLevel;
        return this.level;
      }
      return null;
    }
    this.slow = Math.max(0, this.slow - 1);
    if (dt < QUALITY.fastDt && this.level > 0) {
      this.fast++;
      if (this.fast >= QUALITY.fastFrames * this.backoff) {
        this.fast = 0;
        this.level = (this.level - 1) as QualityLevel;
        this.raisedAt = now;
        return this.level;
      }
    } else {
      this.fast = 0;
    }
    return null;
  }
}
