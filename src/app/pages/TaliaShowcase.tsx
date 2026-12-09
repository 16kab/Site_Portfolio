import '@fontsource/outfit/400.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import './TaliaShowcase.css';

import accueilDark from 'figma:asset/talia-accueil-dark.webp';
import accueilLight from 'figma:asset/talia-accueil-light.webp';
import mobAccueilDark from 'figma:asset/talia-accueil-mobile-dark.webp';
import mobAccueilLight from 'figma:asset/talia-accueil-mobile-light.webp';
import listeDark from 'figma:asset/talia-conversations-dark.webp';
import listeLight from 'figma:asset/talia-conversations-light.webp';
import tableauDark from 'figma:asset/talia-fil-existant-dark.webp';
import tableauLight from 'figma:asset/talia-fil-existant-light.webp';
import filDark from 'figma:asset/talia-fil-reponse-dark.webp';
import filLight from 'figma:asset/talia-fil-reponse-light.webp';
import mobFilDark from 'figma:asset/talia-fil-reponse-mobile-dark.webp';
import mobFilLight from 'figma:asset/talia-fil-reponse-mobile-light.webp';
import projetDark from 'figma:asset/talia-projet-dark.webp';
import projetLight from 'figma:asset/talia-projet-light.webp';
import { useEffect, useRef, useState } from 'react';
import ContactFooter from '../components/ContactFooter';
import PageMeta from '../components/PageMeta';
import { AMBIANCE_NAMES, AMBIANCES } from '../components/talia/nebula/tokens';
import TaliaNebula, {
  type NebulaHandle,
} from '../components/talia/TaliaNebula';
import type { Projet } from '../data/projetsData';
import { useIsDarkMode } from '../hooks';
import { useT } from '../i18n';

/* Chaque écran existe dans les deux thèmes : la page suit celui du portfolio,
   comme le produit suit celui de la personne (M23). */
const SCREENS = [
  { id: 'accueil', dark: accueilDark, light: accueilLight },
  { id: 'fil', dark: filDark, light: filLight },
  { id: 'tableau', dark: tableauDark, light: tableauLight },
  { id: 'projet', dark: projetDark, light: projetLight },
  { id: 'liste', dark: listeDark, light: listeLight },
] as const;

const PHONES = [
  { id: 'mobAccueil', dark: mobAccueilDark, light: mobAccueilLight },
  { id: 'mobFil', dark: mobFilDark, light: mobFilLight },
] as const;

const STRINGS = {
  fr: {
    heroEyebrow: ['Design system', 'Front', '2026'],
    metaRole: 'Design & front',
    metaClient: 'SPVIE Groupe — interne',
    metaYear: '2026',
    metaTools: 'React, TypeScript, Figma',
    scroll: 'Faire défiler',
    manifesteLabel: '01 — Le produit',
    manifesteTitle: ['Un assistant interne, ', 'pas un chatbot de plus.'],
    manifesteP: [
      "Talia est l'assistant IA interne de SPVIE. Rédiger, synthétiser, retrouver une procédure ou une garantie — sans sortir les données du groupe, et sans quitter un cadre autorisé par la DSI.",
      "Ce qu'un outil grand public ne sait pas faire : s'appuyer sur les documents internes et citer ses sources, et orienter chaque demande vers l'agent métier de la business unit qui la pose.",
    ],
    nebuleuseLabel: '02 — La nébuleuse',
    nebuleuseTitle: ['Talia est un personnage, ', 'pas un logo.'],
    nebuleuseP: [
      "Une seule nébuleuse par écran. Elle se condense à l'ouverture, s'agite quand Talia réfléchit, respire quand elle répond, et rétrécit jusqu'à devenir le petit avatar posé devant chaque message.",
      "Celle que vous regardez ici n'est pas une vidéo : c'est le moteur du produit, porté dans cette page. 2 600 particules sur une spirale de Fibonacci, déplacées par un bruit simplex, rastérisées à la main.",
    ],
    nebuleuseNote:
      'Le produit a deux moteurs : un rendu WebGL et un repli Canvas 2D visuellement identique. Le portfolio utilise le second — pas de three.js embarqué pour une seule page.',
    ambiancesLabel: '03 — Dix ambiances',
    ambiancesTitle: ['Une seule app, ', 'dix couleurs.'],
    ambiancesP:
      "Chaque business unit a son ambiance, attribuée et non modifiable : le collaborateur reconnaît la sienne sans avoir à la choisir. L'interface, elle, ne bouge pas d'un pixel — seule Talia change de couleur.",
    ambiancesHint: 'Défilez : la nébuleuse passe d’une ambiance à l’autre.',
    produitLabel: '04 — Le produit',
    produitTitle: ['Ce que ça donne ', 'à l’écran.'],
    screens: {
      accueil: {
        t: "L'accueil",
        b: "La nébuleuse se condense, le champ attend, quatre suggestions. Rien d'autre à l'écran : l'interface reste neutre, Talia seule porte la couleur et le mouvement.",
      },
      fil: {
        t: 'Une réponse, et d’où elle vient',
        b: "L'agent qui a répondu est nommé. La citation est numérotée dans le texte, et la source renvoie au document interne et à sa page. La confiance passe par là.",
      },
      tableau: {
        t: 'Pas seulement du texte',
        b: 'Tableaux comparatifs, formules à copier, listes — la réponse prend la forme de la question. Ici, un comparatif de garanties et la formule Excel qui va avec.',
      },
      projet: {
        t: 'Les projets',
        b: "Un projet regroupe des conversations autour d'instructions et de documents. La mémoire montre noir sur blanc ce que Talia a retenu, et se modifie.",
      },
      liste: {
        t: "L'historique",
        b: 'Conversations épinglées, groupées par temps, recherchables, renommables. Dense sans être tassé : c’est l’écran où l’on passe le plus vite.',
      },
    },
    mobileTitle: 'Et le même produit en poche.',
    mobileNote:
      'Installable depuis Edge comme une app, avec un écran hors ligne.',
    techLabel: '05 — Mon rôle',
    techTitle: ['Le back existait. ', 'Incomplet.'],
    techP: [
      "Je l'ai lu avant de dessiner. Comprendre ce qu'il savait faire, ce qu'il ne savait pas encore, et ce que ça coûtait de le lui apprendre.",
      "Plusieurs évolutions sont parties de là : la vision n'était pas tenable sans elles, et le dev avait besoin qu'on lui dise lesquelles, et pourquoi. Je ne conçois rien que je ne sache pas expliquer jusqu'au bout.",
      "Côté front, le périmètre était clair : design et développement de toute l'interface, en React et TypeScript, du design system aux écrans.",
    ],
    techCards: [
      {
        t: "Lire l'existant",
        b: 'Parcourir le back en place pour savoir ce qui était disponible, à quel coût, et sous quelle forme.',
      },
      {
        t: 'Demander les bonnes évolutions',
        b: 'Identifier ce qui manquait pour tenir la vision produit, et le formuler précisément au développeur back.',
      },
      {
        t: 'Concevoir le système',
        b: 'Jetons, composants, états, 28 animations numérotées et validées une à une en labo.',
      },
      {
        t: 'Construire le front',
        b: "Développer l'interface complète en React et TypeScript, écrans, moteur de nébuleuse compris.",
      },
    ],
    systemeLabel: '06 — Le système',
    systemeTitle: ['Documenté pour ', 'tenir sans moi.'],
    systemeP:
      "Un design system ne vaut que si quelqu'un d'autre peut l'utiliser. Chaque choix est écrit, chaque composant testé, chaque paire de contraste vérifiée.",
    systemeCards: [
      {
        n: '28',
        t: 'animations numérotées',
        b: "De M01, l'entrée de l'accueil, à M28 — chacune avec sa durée, sa courbe et son motif. Validées en labo avant d'être codées.",
      },
      {
        n: '10',
        t: 'ambiances de marque',
        b: 'Une par business unit, imposée. Les palettes s’interpolent canal par canal quand on passe de l’une à l’autre.',
      },
      {
        n: 'AA',
        t: 'WCAG 2.2',
        b: 'Contraste ≥ 4,5:1 vérifié par paires testées, navigation clavier complète, zones annoncées, mouvement réduit respecté.',
      },
      {
        n: '5',
        t: 'typographies de message',
        b: 'Dont Atkinson Hyperlegible, pour la dyslexie et la malvoyance. Thème clair, sombre ou système, au choix.',
      },
    ],
    finTitle: 'Talia peut se tromper.',
    finP: "La mention est permanente sous le champ. C'était un choix, pas une précaution juridique : un assistant qui ne dit jamais ses limites n'est pas digne de confiance.",
  },
  en: {
    heroEyebrow: ['Design system', 'Front-end', '2026'],
    metaRole: 'Design & front-end',
    metaClient: 'SPVIE Group — internal',
    metaYear: '2026',
    metaTools: 'React, TypeScript, Figma',
    scroll: 'Scroll',
    manifesteLabel: '01 — The product',
    manifesteTitle: ['An internal assistant, ', 'not another chatbot.'],
    manifesteP: [
      "Talia is SPVIE's internal AI assistant. Writing, summarising, finding a procedure or a policy clause — without the group's data ever leaving, and within a framework the IT department has approved.",
      'What a consumer tool cannot do: draw on internal documents and cite its sources, and route every request to the business agent of the unit that asked.',
    ],
    nebuleuseLabel: '02 — The nebula',
    nebuleuseTitle: ['Talia is a character, ', 'not a logo.'],
    nebuleuseP: [
      'One nebula per screen. It condenses on arrival, stirs while Talia thinks, breathes as she answers, and shrinks into the small avatar set beside every message.',
      "The one you are looking at is not a video: it is the product's own engine, ported into this page. 2,600 particles on a Fibonacci spiral, moved by simplex noise, rasterised by hand.",
    ],
    nebuleuseNote:
      'The product ships two engines: a WebGL renderer and a visually identical Canvas 2D fallback. This page uses the latter — no three.js shipped for a single page.',
    ambiancesLabel: '03 — Ten moods',
    ambiancesTitle: ['One app, ', 'ten colours.'],
    ambiancesP:
      'Every business unit gets its own mood, assigned and not editable: people recognise theirs without having to pick it. The interface itself never moves — only Talia changes colour.',
    ambiancesHint: 'Scroll: the nebula moves from one mood to the next.',
    produitLabel: '04 — The product',
    produitTitle: ['What it looks like ', 'on screen.'],
    screens: {
      accueil: {
        t: 'The home screen',
        b: 'The nebula condenses, the field waits, four suggestions. Nothing else on screen: the interface stays neutral, Talia alone carries colour and motion.',
      },
      fil: {
        t: 'An answer, and where it came from',
        b: 'The agent that answered is named. The citation is numbered inline, and the source points to the internal document and its page. Trust is built right there.',
      },
      tableau: {
        t: 'Not just text',
        b: 'Comparison tables, formulas to copy, lists — the answer takes the shape of the question. Here, a cover comparison and the Excel formula that goes with it.',
      },
      projet: {
        t: 'Projects',
        b: 'A project groups conversations around instructions and documents. Memory shows in plain sight what Talia has retained, and can be edited.',
      },
      liste: {
        t: 'History',
        b: 'Pinned conversations, grouped by time, searchable, renameable. Dense without being cramped: this is the screen people move through fastest.',
      },
    },
    mobileTitle: 'And the same product in your pocket.',
    mobileNote: 'Installable from Edge as an app, with an offline screen.',
    techLabel: '05 — My role',
    techTitle: ['The back end existed. ', 'Unfinished.'],
    techP: [
      'I read it before drawing anything. Understanding what it could already do, what it could not do yet, and what it would cost to teach it.',
      'Several changes came out of that: the vision would not hold without them, and the developer needed someone to say which ones, and why. I design nothing I cannot explain all the way down.',
      'On the front end the scope was clear: designing and building the whole interface in React and TypeScript, from the design system to the screens.',
    ],
    techCards: [
      {
        t: 'Read what was there',
        b: 'Go through the existing back end to know what was available, at what cost, and in what shape.',
      },
      {
        t: 'Ask for the right changes',
        b: 'Identify what was missing to hold the product vision, and state it precisely to the back-end developer.',
      },
      {
        t: 'Design the system',
        b: 'Tokens, components, states, 28 numbered animations validated one by one in a lab.',
      },
      {
        t: 'Build the front end',
        b: 'Develop the full interface in React and TypeScript, screens and nebula engine included.',
      },
    ],
    systemeLabel: '06 — The system',
    systemeTitle: ['Documented to ', 'hold without me.'],
    systemeP:
      'A design system is only worth something if someone else can use it. Every choice is written down, every component tested, every contrast pair checked.',
    systemeCards: [
      {
        n: '28',
        t: 'numbered animations',
        b: 'From M01, the home screen entrance, to M28 — each with its duration, its curve and its pattern. Validated in a lab before being coded.',
      },
      {
        n: '10',
        t: 'brand moods',
        b: 'One per business unit, assigned. Palettes interpolate channel by channel when moving from one to the next.',
      },
      {
        n: 'AA',
        t: 'WCAG 2.2',
        b: 'Contrast ≥ 4.5:1 verified through tested pairs, full keyboard navigation, announced regions, reduced motion honoured.',
      },
      {
        n: '5',
        t: 'message typefaces',
        b: 'Including Atkinson Hyperlegible, for dyslexia and low vision. Light, dark or system theme, as you prefer.',
      },
    ],
    finTitle: 'Talia can be wrong.',
    finP: 'The line sits permanently under the field. It was a choice, not a legal precaution: an assistant that never states its limits does not deserve trust.',
  },
};

/** Repères de scroll : où la nébuleuse doit se poser, section par section. */
type Stage = {
  /** Sélecteur de l'ancre dans la page. */
  anchor: string;
  /** Rayon = demi-largeur de l'ancre × ce facteur. */
  radius: number;
  density: number;
  gather: number;
  opacity: number;
};

const STAGES: Record<string, Stage> = {
  hero: {
    anchor: '.t-anchor-hero',
    radius: 1,
    density: 1.05,
    gather: 1,
    opacity: 1,
  },
  manifeste: {
    anchor: '.t-anchor-manif',
    radius: 1,
    density: 1.05,
    gather: 1,
    opacity: 0.7,
  },
  nebuleuse: {
    anchor: '.t-anchor-neb',
    radius: 1,
    density: 1.05,
    gather: 1,
    opacity: 1,
  },
  ambiances: {
    anchor: '.t-anchor-amb',
    radius: 1,
    density: 1.05,
    gather: 1,
    opacity: 1,
  },
  // M02 : la nébuleuse devient le mini-avatar — moins de particules, plus petite.
  avatar: {
    anchor: '.t-anchor-avatar',
    radius: 0.74,
    density: 0.17,
    gather: 1,
    opacity: 1,
  },
  // Puis elle s'efface : les captures ont besoin d'un fond propre.
  ecrans: {
    anchor: '.t-anchor-avatar',
    radius: 0.74,
    density: 0.17,
    gather: 1,
    opacity: 0,
  },
  technique: {
    anchor: '.t-anchor-tech',
    radius: 1,
    density: 0.8,
    gather: 1,
    opacity: 0.6,
  },
  systeme: {
    anchor: '.t-anchor-tech',
    radius: 1,
    density: 0.8,
    gather: 1,
    opacity: 0,
  },
  // Dispersion finale : les particules repartent dans toute la scène.
  fin: {
    anchor: '.t-anchor-fin',
    radius: 1,
    density: 1.05,
    gather: 0.08,
    opacity: 0.85,
  },
};

export default function TaliaShowcase({ projet }: { projet: Projet }) {
  const t = useT(STRINGS);
  const isDark = useIsDarkMode();
  const rootRef = useRef<HTMLDivElement>(null);
  const neb = useRef<NebulaHandle>(null);
  const [opacity, setOpacity] = useState(1);
  const [ambiance, setAmbiance] = useState(0);
  const ambianceRef = useRef(0);

  /* Un seul passage au scroll : il choisit l'étape active (la section dont le
     centre est le plus proche du centre de l'écran), pose la cible de la
     nébuleuse sur l'ancre correspondante, et — dans la section des ambiances —
     la fait changer de couleur ligne par ligne (M24). */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;

    function read() {
      const r = rootRef.current;
      if (!r) return;
      const vh = innerHeight;
      const sections = Array.from(
        r.querySelectorAll<HTMLElement>('[data-stage]'),
      );
      const mid = vh / 2;
      let best: HTMLElement | null = null;
      let bestDist = Infinity;
      for (const s of sections) {
        const rect = s.getBoundingClientRect();
        // La section qui contient le centre de l'écran : réponse exacte quelle
        // que soit sa hauteur. Le « centre le plus proche » se trompait dès
        // qu'une section faisait plusieurs écrans.
        if (rect.top <= mid && rect.bottom > mid) {
          best = s;
          break;
        }
        const d = rect.top > mid ? rect.top - mid : mid - rect.bottom;
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      const stage = STAGES[best?.dataset.stage ?? 'hero'] ?? STAGES.hero;
      setOpacity(stage.opacity);
      const anchor = r.querySelector<HTMLElement>(stage.anchor);
      if (anchor) {
        const ar = anchor.getBoundingClientRect();
        neb.current?.target({
          x: ar.left + ar.width / 2 - innerWidth / 2,
          y: -(ar.top + ar.height / 2 - vh / 2),
          r: (ar.width / 2) * stage.radius,
          density: stage.density,
          gather: stage.gather,
        });
      }

      // Ambiance active : la ligne la plus proche du centre de l'écran.
      const rows = Array.from(r.querySelectorAll<HTMLElement>('.t-amb-row'));
      if (rows.length) {
        let pick = ambianceRef.current;
        let pickDist = Infinity;
        rows.forEach((row, i) => {
          const rect = row.getBoundingClientRect();
          const d = Math.abs(rect.top + rect.height / 2 - vh / 2);
          if (d < pickDist) {
            pickDist = d;
            pick = i;
          }
        });
        if (pick !== ambianceRef.current) {
          ambianceRef.current = pick;
          setAmbiance(pick);
          neb.current?.ambiance(AMBIANCE_NAMES[pick], 500);
        }
      }
    }

    let ticking = false;
    const schedule = () => {
      if (ticking) return;
      ticking = true;
      raf = requestAnimationFrame(() => {
        read();
        ticking = false;
      });
    };
    read();
    document.body.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(raf);
      document.body.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const accent = AMBIANCES[AMBIANCE_NAMES[ambiance]].accent;

  return (
    <div
      className="talia-showcase"
      ref={rootRef}
      style={{ '--amb': accent } as React.CSSProperties}
    >
      <PageMeta
        title={`${projet.title} — Alexis Kabiche`}
        description={projet.description}
        path={`/projets/${projet.id}`}
      />

      {/* Fond du hero, sorti de la section : l'image du projet est la cible du
          morph depuis la liste, et le voile la recouvre presque entièrement.
          Il reste SOUS la nébuleuse, qui se condense par-dessus. */}
      <div className="t-hero-bg" aria-hidden="true">
        <img
          className="t-hero-cover"
          src={projet.image}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <div className="t-hero-scrim" />
      </div>

      {/* Scène fixe : une seule nébuleuse pour toute la page, entre le fond du
          hero et le texte. */}
      <TaliaNebula ref={neb} isDark={isDark} opacity={opacity} />

      <section className="t-hero" data-stage="hero">
        <i className="t-anchor t-anchor-hero" aria-hidden="true" />
        <div className="t-hero-in">
          <span className="t-ey">
            {t.heroEyebrow.map((e) => (
              <span key={e}>{e}</span>
            ))}
          </span>
          <h1>Talia</h1>
          <p className="t-hero-sub">{projet.subtitle}</p>
          <div className="t-meta">
            <span>{t.metaRole}</span>
            <span>{t.metaClient}</span>
            <span>{t.metaYear}</span>
            <span>{t.metaTools}</span>
          </div>
        </div>
        <span className="t-scroll" aria-hidden="true">
          {t.scroll}
        </span>
      </section>

      <section className="t-sec t-manifeste" data-stage="manifeste">
        <i className="t-anchor t-anchor-manif" aria-hidden="true" />
        <span className="t-label">{t.manifesteLabel}</span>
        <h2 className="t-lead">
          {t.manifesteTitle[0]}
          <em>{t.manifesteTitle[1]}</em>
        </h2>
        <div className="t-cols">
          {t.manifesteP.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </section>

      <section className="t-sec t-neb" data-stage="nebuleuse">
        <div className="t-neb-text">
          <span className="t-label">{t.nebuleuseLabel}</span>
          <h2 className="t-lead">
            {t.nebuleuseTitle[0]}
            <em>{t.nebuleuseTitle[1]}</em>
          </h2>
          {t.nebuleuseP.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <p className="t-note">{t.nebuleuseNote}</p>
        </div>
        <div className="t-neb-stage">
          <i className="t-anchor t-anchor-neb" aria-hidden="true" />
        </div>
      </section>

      <section className="t-sec t-amb" data-stage="ambiances">
        <div className="t-amb-head">
          <span className="t-label">{t.ambiancesLabel}</span>
          <h2 className="t-lead">
            {t.ambiancesTitle[0]}
            <em>{t.ambiancesTitle[1]}</em>
          </h2>
          <p>{t.ambiancesP}</p>
          <p className="t-note">{t.ambiancesHint}</p>
        </div>
        <div className="t-amb-grid">
          <div className="t-amb-list">
            {AMBIANCE_NAMES.map((name, i) => (
              <div
                className={`t-amb-row${i === ambiance ? ' on' : ''}`}
                key={name}
              >
                <span className="t-amb-n">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="t-amb-name">{AMBIANCES[name].label}</span>
                <span className="t-amb-swatches">
                  {AMBIANCES[name].nebula.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <span className="t-amb-hex">{AMBIANCES[name].accent}</span>
              </div>
            ))}
          </div>
          <div className="t-amb-stage">
            <i className="t-anchor t-anchor-amb" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="t-sec t-produit">
        <div className="t-prod-head" data-stage="avatar">
          <i className="t-anchor t-anchor-avatar" aria-hidden="true" />
          <div>
            <span className="t-label">{t.produitLabel}</span>
            <h2 className="t-lead">
              {t.produitTitle[0]}
              <em>{t.produitTitle[1]}</em>
            </h2>
          </div>
        </div>
        <div className="t-screens" data-stage="ecrans">
          {SCREENS.map((s) => {
            const c = t.screens[s.id];
            return (
              <figure className="t-screen" key={s.id}>
                <img
                  src={isDark ? s.dark : s.light}
                  alt={c.t}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>
                  <strong>{c.t}</strong>
                  <span>{c.b}</span>
                </figcaption>
              </figure>
            );
          })}
        </div>
        <div className="t-mobile" data-stage="ecrans">
          <h3>{t.mobileTitle}</h3>
          <div className="t-phones">
            {PHONES.map((p) => (
              <img
                key={p.id}
                src={isDark ? p.dark : p.light}
                alt=""
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
          <p className="t-note">{t.mobileNote}</p>
        </div>
      </section>

      <section className="t-sec t-tech" data-stage="technique">
        <i className="t-anchor t-anchor-tech" aria-hidden="true" />
        <span className="t-label">{t.techLabel}</span>
        <h2 className="t-lead">
          {t.techTitle[0]}
          <em>{t.techTitle[1]}</em>
        </h2>
        <div className="t-cols">
          {t.techP.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        <ol className="t-steps">
          {t.techCards.map((c, i) => (
            <li key={c.t}>
              <span className="t-step-n">{String(i + 1).padStart(2, '0')}</span>
              <strong>{c.t}</strong>
              <span>{c.b}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="t-sec t-system" data-stage="systeme">
        <span className="t-label">{t.systemeLabel}</span>
        <h2 className="t-lead">
          {t.systemeTitle[0]}
          <em>{t.systemeTitle[1]}</em>
        </h2>
        <p className="t-system-p">{t.systemeP}</p>
        <div className="t-facts">
          {t.systemeCards.map((c) => (
            <div className="t-fact" key={c.t}>
              <span className="t-fact-n">{c.n}</span>
              <strong>{c.t}</strong>
              <span>{c.b}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="t-sec t-fin" data-stage="fin">
        <i className="t-anchor t-anchor-fin" aria-hidden="true" />
        <h2 className="t-fin-title">{t.finTitle}</h2>
        <p>{t.finP}</p>
      </section>

      <ContactFooter />
    </div>
  );
}
