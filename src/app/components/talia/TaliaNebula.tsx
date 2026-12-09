import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { NebulaEngine } from './nebula/NebulaEngine';
import { NEBULA_LOOK } from './nebula/states';
import { AMBIANCES, M01_ENTREE, ressortDoux } from './nebula/tokens';

/**
 * La nébuleuse de Talia dans le portfolio. Un seul moteur pour toute la page :
 * elle se condense à l'arrivée (M01), change de couleur d'ambiance (M24),
 * rétrécit jusqu'au mini-avatar (M02) et se disperse à la fin — le langage de
 * mouvement du produit, repris tel quel.
 *
 * Le composant n'affiche qu'un calque fixe derrière le contenu. La page lui
 * donne une cible ; la boucle d'animation s'en approche en continu, ce qui
 * évite les sauts d'un repère de scroll à l'autre.
 */

/** Courbe « doux » de Talia, forme CSS (la forme JS vit dans tokens.ts). */
const EASE_DOUX_CSS = 'cubic-bezier(0.22, 0.61, 0.36, 1)';

/* Ressort qui porte la nébuleuse d'un repère à l'autre. Sous-amorti (ζ ≈ 0,62)
   comme le « ressort doux » du produit : elle part franchement, dépasse un peu
   sa cible et y revient. Amorti critique, le trajet était juste — et mort. */
const GLIDE = 4.6;
const DAMPING = 0.62;
/** Rattrapage des réglages non spatiaux (densité, condensation). */
const SETTLE = 0.22;
/* Rayon de référence : celui de la nébuleuse dans le produit. Au-delà, la
   taille des points suit le rayon — sinon 2 600 particules étalées sur dix
   fois la surface donnent une nébuleuse pâle et clairsemée. */
const REF_RADIUS = 90;

export interface NebulaTarget {
  /** Centre en px CSS, 0 = centre de la scène, y vers le haut. */
  x: number;
  y: number;
  /** Rayon en px CSS. */
  r: number;
  /** Part des particules : 1,05 = toutes, 0,16 = mini-avatar. */
  density: number;
  /** 1 = sphère, 0 = dispersée sur toute la scène. */
  gather: number;
}

export interface NebulaHandle {
  /** Nouvelle cible ; la boucle s'en approche image par image. */
  target(t: Partial<NebulaTarget>): void;
  /** Pose la cible sans transition (premier placement). */
  snapTo(t: Partial<NebulaTarget>): void;
  /** Palette d'ambiance, interpolée canal par canal (M24). */
  ambiance(name: keyof typeof AMBIANCES, durationMs?: number): void;
  /** Repos, réflexion, réponse : amplitude et vitesse du bruit. */
  state(s: 'repos' | 'reflexion' | 'reponse'): void;
}

interface TaliaNebulaProps {
  isDark: boolean;
  opacity?: number;
}

/* forwardRef : en React 18 une fonction composant ne reçoit pas `ref` comme
   prop ordinaire — sans cela, useImperativeHandle n'aurait rien à remplir et
   la page ne pourrait plus piloter la nébuleuse. */
const TaliaNebula = forwardRef<NebulaHandle, TaliaNebulaProps>(
  function TaliaNebula({ isDark, opacity = 1 }, ref) {
    const hostRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<NebulaEngine | null>(null);
    const goal = useRef<NebulaTarget>({
      x: 0,
      y: 0,
      r: 180,
      density: 1.05,
      gather: 1,
    });
    const live = useRef<NebulaTarget | null>(null);
    /** Vitesse du ressort, par axe. */
    const vel = useRef({ x: 0, y: 0, r: 0 });
    const look = useRef(NEBULA_LOOK.dark);

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let engine: NebulaEngine;
      try {
        engine = new NebulaEngine(host);
      } catch {
        // Canvas 2D indisponible : la page reste lisible sans la nébuleuse.
        return;
      }
      engineRef.current = engine;
      engine.setPalette(AMBIANCES.iris.nebula);
      const g = goal.current;
      live.current = { ...g };
      engine.set({ x: g.x, y: g.y, r: g.r, density: g.density });

      const observer = new ResizeObserver(() => {
        engine.resize();
        engine.flush();
      });
      observer.observe(host);

      /* M01 : les particules sont dispersées sur toute la scène et se rassemblent
       en 1 600 ms sur la courbe « ressort doux » — l'ouverture de l'accueil de
       Talia, à l'identique.

       En mouvement réduit, cette entrée et l'ondulation sont coupées, mais la
       nébuleuse continue de suivre placement et couleur : elle se pose
       directement à la cible, comme dans le produit. */
      const start = performance.now();
      if (reduced) {
        engine.setStill(true);
        engine.set({ gather: 1 });
      } else {
        engine.set({ gather: 0 });
        engine.noteTransition(M01_ENTREE.duration, start);
      }
      let last = start;
      let raf = 0;
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const entry = reduced
          ? 1
          : Math.min(1, (now - start) / M01_ENTREE.duration);
        const cur = live.current;
        if (cur) {
          const g = goal.current;
          if (reduced) {
            cur.x = g.x;
            cur.y = g.y;
            cur.r = g.r;
            cur.density = g.density;
            cur.gather = g.gather;
          } else {
            // Ressort sur le placement : la nébuleuse ne colle pas au scroll,
            // elle s'élance vers le repère suivant, le dépasse à peine et s'y
            // repose.
            const v = vel.current;
            for (const axis of ['x', 'y', 'r'] as const) {
              const a =
                -2 * DAMPING * GLIDE * v[axis] -
                GLIDE * GLIDE * (cur[axis] - g[axis]);
              v[axis] += a * dt;
              cur[axis] += v[axis] * dt;
            }
            const k = 1 - SETTLE ** dt;
            cur.density += (g.density - cur.density) * k;
            cur.gather += (g.gather - cur.gather) * k;
          }
          engine.set({
            x: cur.x,
            y: cur.y,
            r: cur.r,
            density: cur.density,
            // La taille des points suit le rayon : la densité apparente, donc
            // l'éclat, reste celle du produit quelle que soit l'échelle.
            pointPx: look.current.pointPx * Math.max(1, cur.r / REF_RADIUS),
            // Tant que M01 n'est pas finie, c'est elle qui tient la condensation.
            gather: entry < 1 ? ressortDoux(entry) * cur.gather : cur.gather,
          });
        }
        engine.snap();
        engine.tick(dt, now);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        observer.disconnect();
        engine.dispose();
        engineRef.current = null;
      };
    }, []);

    /* Le rendu clair a ses propres réglages : sur fond pâle la nébuleuse
     paraissait délavée (réglage validé côté Talia). */
    useEffect(() => {
      look.current = NEBULA_LOOK[isDark ? 'dark' : 'light'];
      engineRef.current?.set({ vivid: look.current.vivid });
    }, [isDark]);

    useImperativeHandle(
      ref,
      (): NebulaHandle => ({
        target: (t) => {
          Object.assign(goal.current, t);
        },
        snapTo: (t) => {
          Object.assign(goal.current, t);
          if (live.current) Object.assign(live.current, goal.current);
          vel.current = { x: 0, y: 0, r: 0 };
          const g = goal.current;
          engineRef.current?.set({
            x: g.x,
            y: g.y,
            r: g.r,
            density: g.density,
          });
        },
        ambiance: (name, durationMs = 500) => {
          engineRef.current?.setPalette(AMBIANCES[name].nebula, durationMs);
        },
        state: (s) => engineRef.current?.setState(s),
      }),
      [],
    );

    return (
      <div
        className="talia-nebula-scene"
        ref={hostRef}
        aria-hidden="true"
        style={{ opacity, transition: `opacity 420ms ${EASE_DOUX_CSS}` }}
      />
    );
  },
);

export default TaliaNebula;
