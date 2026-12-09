import { mixPalette } from './color';
import {
  fibonacciSphere,
  mulberry32,
  type Rng,
  scatterPositions,
} from './geometry';
import { QualityGovernor } from './qualityGovernor';
import {
  clearRect,
  type Geometry2D,
  type PixelRect,
  paletteComponents,
  rasterize,
  rotationXY,
} from './raster2d';
import {
  ERROR_PALETTE,
  NEBULA,
  NEBULA_STATES,
  type NebulaState,
} from './states';
import { AMBIANCES, DRAW_GAP_MS, EASE } from './tokens';

/**
 * La nébuleuse de Talia, en Canvas 2D. Porté depuis `Nebula2DEngine` du design
 * system Talia (ia-chat-spvie) — le repli sans WebGL, que la doc du projet
 * décrit comme indiscernable du rendu three.js à l'œil. Le portfolio n'embarque
 * donc pas three.js pour une seule page.
 *
 * Une seule nébuleuse par scène : elle se condense (`gather`), se déplace et
 * rétrécit (`x`, `y`, `r`), s'allège (`density`) jusqu'à devenir le mini-avatar.
 */
export interface NebulaPlacement {
  x: number;
  y: number;
  r: number;
}

export interface NebulaParams {
  x?: number;
  y?: number;
  r?: number;
  gather?: number;
  density?: number;
  pointPx?: number;
  vivid?: number;
}

export interface NebulaEngineOptions {
  seed?: number;
  count?: number;
}

const FULL_DENSITY = 1.05;

export class NebulaEngine {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly rng: Rng;
  private readonly count: number;
  private readonly geo: Geometry2D;
  private readonly listeners = new AbortController();
  private image: ImageData | null = null;
  /** Tampon de calcul réutilisé d'un redimensionnement à l'autre. */
  private buffer: Uint8ClampedArray<ArrayBuffer> | null = null;
  /** Rectangle dessiné à l'image précédente, effacé à la suivante. */
  private drawn: PixelRect | null = null;
  private readonly rot = new Float64Array(9);
  private colors: Float32Array;
  private width = -1;
  private height = -1;
  private dpr = 1;
  private radius = 45;
  private gather = 1;
  private density = FULL_DENSITY;
  private pointPx: number = NEBULA.pointPx;
  private vivid: number = NEBULA.vivid;
  private state: NebulaState = 'repos';
  private live = {
    amp: NEBULA_STATES.repos.amp,
    freq: NEBULA_STATES.repos.freq,
    speed: NEBULA_STATES.repos.speed,
  };
  private time = 0;
  private spin = 0;
  private still = false;
  private dirty = true;
  private readonly governor = new QualityGovernor();
  private skipped = 0;
  private lastDraw = Number.NEGATIVE_INFINITY;
  private palette: readonly string[] = AMBIANCES.iris.nebula;
  private shown: readonly string[] = AMBIANCES.iris.nebula;
  private paletteTween: {
    from: readonly string[];
    start: number;
    elapsed: number;
    duration: number;
  } | null = null;
  private disposed = false;
  private center = { x: 0, y: 0 };
  private cssWidth = 0;
  private cssHeight = 0;
  private snapX = 0;
  private snapY = 0;

  constructor(
    private readonly host: HTMLElement,
    options: NebulaEngineOptions = {},
  ) {
    this.rng = mulberry32(options.seed ?? 1);
    this.count = options.count ?? NEBULA.count;
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponible');
    this.ctx = ctx;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.dataset.nebula = '';
    Object.assign(this.canvas.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      transformOrigin: '0 0',
      display: 'block',
      pointerEvents: 'none',
    });
    const { positions, rnd } = fibonacciSphere(this.count, this.rng);
    this.geo = { positions, rnd, scatter: new Float32Array(this.count * 3) };
    this.colors = paletteComponents(this.palette, AMBIANCES.iris.nebula);
    host.appendChild(this.canvas);
    this.resize();
    document.addEventListener('visibilitychange', this.onVisibility, {
      signal: this.listeners.signal,
    });
  }

  /** Ne touche au canvas que si la taille ou la densité de pixels a changé. */
  resize(): void {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === this.width && h === this.height && dpr === this.dpr) return;
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    /* Mémoire d'image arrondie au pixel physique inférieur, puis ramenée à un
       pixel d'image par pixel physique : sans ça le navigateur rééchantillonne
       toute l'image et chaque point s'étale sur deux pixels, plus pâle. */
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.cssWidth = this.canvas.width / dpr;
    this.cssHeight = this.canvas.height / dpr;
    this.image = !document.hidden ? this.makeImage() : null;
    this.drawn = null;
    this.geo.scatter.set(scatterPositions(this.count, w, h, this.rng));
    this.touch();
    this.snap(true);
  }

  /** Pose le coin du canvas sur un pixel physique. */
  snap(force = false): void {
    const dpr = this.dpr;
    const r = this.host.getBoundingClientRect();
    const x = Math.round(r.left * dpr) / dpr - r.left;
    const y = Math.round(r.top * dpr) / dpr - r.top;
    if (
      !force &&
      Math.abs(x - this.snapX) < 1e-4 &&
      Math.abs(y - this.snapY) < 1e-4
    )
      return;
    this.snapX = x;
    this.snapY = y;
    const sx = this.cssWidth / Math.max(1, this.width);
    const sy = this.cssHeight / Math.max(1, this.height);
    const move = x === 0 && y === 0 ? '' : `translate(${x}px, ${y}px)`;
    const scale = sx === 1 && sy === 1 ? '' : `scale(${sx}, ${sy})`;
    this.canvas.style.transform = `${move} ${scale}`.trim();
    this.touch();
  }

  /** Redessine tout de suite si un réglage a changé depuis la dernière image. */
  flush(): void {
    if (this.dirty) this.render();
  }

  /** Placement centré sur un élément, sans l'appliquer. */
  placementFor(anchor: Element, radiusFactor = 1): NebulaPlacement {
    const hr = this.host.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    return {
      x: ar.left + ar.width / 2 - hr.left - hr.width / 2,
      y: -(ar.top + ar.height / 2 - hr.top - hr.height / 2),
      r: (ar.width / 2) * radiusFactor,
    };
  }

  placeAt(anchor: Element, radiusFactor = 1): NebulaPlacement {
    const placement = this.placementFor(anchor, radiusFactor);
    this.set(placement);
    return placement;
  }

  set(p: NebulaParams): void {
    if (p.x !== undefined) this.center.x = p.x;
    if (p.y !== undefined) this.center.y = p.y;
    if (p.r !== undefined) this.radius = p.r;
    if (p.gather !== undefined) this.gather = p.gather;
    if (p.density !== undefined)
      this.density = Math.min(p.density, FULL_DENSITY);
    if (p.pointPx !== undefined) this.pointPx = p.pointPx;
    if (p.vivid !== undefined) this.vivid = p.vivid;
    this.touch();
  }

  getParams(): Required<NebulaParams> {
    const c = this.center;
    return {
      x: c.x,
      y: c.y,
      r: this.radius,
      gather: this.gather,
      density: this.density,
      pointPx: this.pointPx,
      vivid: this.vivid,
    };
  }

  /** M24 : une interruption repart des couleurs affichées. */
  setPalette(colors: readonly string[], durationMs = 0): void {
    this.palette = [...colors];
    this.paletteTween =
      durationMs > 0 && !this.still
        ? {
            from: this.shown,
            start: performance.now(),
            elapsed: 0,
            duration: durationMs,
          }
        : null;
    if (this.paletteTween) this.governor.quiet(performance.now(), durationMs);
    this.applyColors();
    this.touch();
  }

  setState(state: NebulaState): void {
    this.state = state;
    this.applyColors();
    this.touch();
  }

  /** Mouvement réduit : la nébuleuse ne bouge plus, mais suit couleur et placement. */
  setStill(still: boolean): void {
    this.still = still;
    if (still && this.paletteTween) {
      this.paletteTween = null;
      this.applyColors();
    }
    this.touch();
  }

  tick(dt: number, now = performance.now()): void {
    if (this.disposed) return;
    if (this.paletteTween) {
      this.paletteTween.elapsed = Math.max(0, now - this.paletteTween.start);
      const done = this.paletteTween.elapsed >= this.paletteTween.duration;
      this.applyColors();
      if (done) this.paletteTween = null;
      this.dirty = true;
    }
    if (this.governor.frame(dt, now) !== null) {
      this.skipped = 0;
      this.touch();
    }
    if (this.still) {
      if (this.dirty) this.render();
      return;
    }
    const target = NEBULA_STATES[this.state];
    const k = 1 - 0.02 ** dt;
    this.live.amp += (target.amp - this.live.amp) * k;
    this.live.freq += (target.freq - this.live.freq) * k;
    this.live.speed += (target.speed - this.live.speed) * k;
    this.time += dt * this.live.speed;
    this.spin += dt * 0.15;
    /* Qualité dégradée : seules les images d'animation sont sautées ; un
       changement demandé est dessiné tout de suite. Le temps avance quand
       même, la vitesse apparente ne change pas. */
    if (
      this.governor.level > 0 &&
      !this.dirty &&
      this.skipped < this.governor.level
    ) {
      this.skipped++;
      return;
    }
    if (!this.dirty && now - this.lastDraw < DRAW_GAP_MS) return;
    this.skipped = 0;
    this.lastDraw = now;
    this.render();
  }

  /** Une transition connue : ses images lentes ne comptent pas dans la qualité. */
  noteTransition(durationMs: number, now = performance.now()): void {
    this.governor.quiet(now, durationMs);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.listeners.abort();
    this.image = null;
    this.buffer = null;
    this.canvas.remove();
    this.canvas.width = 0;
    this.canvas.height = 0;
  }

  /** Image vierge posée sur le plus grand tampon déjà alloué (+ 25 % de marge). */
  private makeImage(): ImageData | null {
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w <= 0 || h <= 0) return null;
    const n = w * h * 4;
    if (!this.buffer || this.buffer.length < n)
      this.buffer = new Uint8ClampedArray(
        this.buffer ? Math.ceil(n * 1.25) : n,
      );
    else this.buffer.fill(0, 0, n);
    return new ImageData(this.buffer.subarray(0, n), w, h);
  }

  private touch(): void {
    this.dirty = true;
  }

  private applyColors(): void {
    let colors: readonly string[] = this.palette;
    if (this.state === 'erreur') colors = ERROR_PALETTE;
    else if (this.paletteTween)
      colors = mixPalette(
        this.paletteTween.from,
        this.palette,
        EASE.doux(
          Math.min(1, this.paletteTween.elapsed / this.paletteTween.duration),
        ),
      );
    if (this.state !== 'erreur') this.shown = colors;
    this.colors = paletteComponents(colors, AMBIANCES.iris.nebula);
  }

  private onVisibility = (): void => {
    if (document.hidden) {
      // Le canvas garde l'image affichée ; seul le tampon CPU est libéré.
      this.image = null;
      this.buffer = null;
      this.dirty = true;
    } else {
      this.noteTransition(1000);
      this.flush();
    }
  };

  private render(): void {
    if (this.disposed || document.hidden) return;
    if (!this.image) this.image = this.makeImage();
    this.dirty = false;
    const image = this.image;
    if (!image) return;
    const s = NEBULA_STATES[this.state];
    rotationXY(Math.sin(this.time * 0.3) * 0.2, this.spin, this.rot);
    const previous = this.drawn;
    if (previous) clearRect(image.data, image.width, previous);
    const drawn = rasterize(image.data, this.geo, {
      width: image.width,
      height: image.height,
      dpr: this.dpr,
      /* Centre demandé ramené au repère du canvas : décalage de calage et
         arrondi de sa taille compensés. */
      cx: this.center.x + (this.width - this.cssWidth) / 2 - this.snapX,
      cy: this.center.y - (this.height - this.cssHeight) / 2 + this.snapY,
      radius:
        this.radius * (1 + s.pulse * Math.sin(this.time * Math.PI * 1.25)),
      time: this.time,
      amp: this.live.amp,
      freq: this.live.freq,
      rot: this.rot,
      gather: this.gather,
      density: this.density,
      pointPx: this.pointPx,
      vivid: this.vivid,
      colors: this.colors,
    });
    /* Seule la zone qui a changé est recopiée : l'ancienne emprise et la nouvelle. */
    const dirty = union(previous, drawn);
    if (dirty)
      this.ctx.putImageData(
        image,
        0,
        0,
        dirty.x0,
        dirty.y0,
        dirty.x1 - dirty.x0,
        dirty.y1 - dirty.y0,
      );
    this.drawn = drawn;
  }
}

function union(a: PixelRect | null, b: PixelRect | null): PixelRect | null {
  if (!a) return b;
  if (!b) return a;
  return {
    x0: Math.min(a.x0, b.x0),
    y0: Math.min(a.y0, b.y0),
    x1: Math.max(a.x1, b.x1),
    y1: Math.max(a.y1, b.y1),
  };
}
