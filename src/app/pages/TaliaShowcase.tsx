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
    metaTools: 'React, TypeScript',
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
    produitLabel: '03 — À l’écran',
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
    mobileTitle: 'Et le même produit en poche',
    mobileNote:
      'Installable depuis Edge comme une app, avec un écran hors ligne. Les mêmes composants, le même système — pas une version au rabais.',
    techLabel: '04 — Mon rôle',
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
        b: 'Jetons, composants, états, 29 animations numérotées et validées une à une en labo.',
      },
      {
        t: 'Construire le front',
        b: "Développer l'interface complète en React et TypeScript, écrans, moteur de nébuleuse compris.",
      },
    ],
    systemeLabel: '05 — Le design system',
    systemeTitle: ['Un système complet, ', 'documenté pour tenir sans moi.'],
    systemeP:
      "Un design system ne vaut que si quelqu'un d'autre peut l'utiliser sans me demander. Chaque composant a son statut et sa page de documentation, chaque valeur est un jeton, chaque règle est tenue par un test qui casse la CI quand on la franchit.",
    systemeCards: [
      {
        n: '53',
        t: 'composants documentés',
        b: '52 stables, un déprécié et signalé comme tel. Statut, variantes, états et usages réels : chacun a sa page.',
      },
      {
        n: '202',
        t: 'jetons de design',
        b: 'Couleur, espace, rayon, ombre, typographie, durée. Aucune valeur en dur dans un composant — un test d’hygiène le vérifie.',
      },
      {
        n: '29',
        t: 'animations numérotées',
        b: "De M01, l'entrée de l'accueil, à M29. Chacune a sa durée, sa courbe et son motif, validées en labo avant d'être codées.",
      },
      {
        n: '524',
        t: 'fichiers de tests',
        b: 'Jetons, composants, états, contrastes, mouvement réduit. Le système est tenu par ses tests, pas par ma mémoire.',
      },
      {
        n: '10',
        t: 'ambiances de marque',
        b: 'Une par business unit, attribuée et non modifiable. Les palettes s’interpolent canal par canal d’une ambiance à l’autre.',
      },
      {
        n: '6',
        t: 'typographies de message',
        b: 'Dont Atkinson Hyperlegible, dessinée pour la dyslexie et la malvoyance. Au choix de la personne, avec la taille et l’interligne.',
      },
    ],
    ambiancesTitle: 'Dix ambiances, une par business unit',
    ambiancesP:
      'Le collaborateur reconnaît la sienne sans avoir à la choisir. L’interface, elle, ne bouge pas d’un pixel — seule Talia change de couleur, ici au fil de la page.',
    a11yTitle: ['Accessible par défaut, ', 'pas en rattrapage.'],
    a11yP:
      'WCAG 2.2 niveau AA et RGAA 4.1 — tenus par des tests automatisés, pas par une bonne intention en fin de projet.',
    a11yList: [
      {
        t: 'Contraste',
        b: 'Chaque paire texte/fond est vérifiée par un test, dans les trois thèmes — clair, sombre et système. Un jeton qui passe sous 4,5:1 fait échouer la CI.',
      },
      {
        t: 'Clavier',
        b: 'Tout le produit se traverse sans souris. Anneau de focus visible partout, ordre de tabulation vérifié écran par écran, raccourcis documentés.',
      },
      {
        t: 'Lecteurs d’écran',
        b: 'Régions nommées, états annoncés, réponse en cours signalée puis annoncée une fois terminée — pas mot par mot.',
      },
      {
        t: 'Lecture',
        b: 'Six typographies de message, taille et interligne réglables, thème au choix. Les préférences suivent la personne d’une session à l’autre.',
      },
      {
        t: 'Mouvement',
        b: 'Chacune des 29 animations a sa version réduite. En mouvement réduit, la nébuleuse se pose sans s’agiter — y compris sur cette page.',
      },
    ],
  },
  en: {
    heroEyebrow: ['Design system', 'Front-end', '2026'],
    metaRole: 'Design & front-end',
    metaClient: 'SPVIE Group — internal',
    metaYear: '2026',
    metaTools: 'React, TypeScript',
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
    produitLabel: '03 — On screen',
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
    mobileTitle: 'And the same product in your pocket',
    mobileNote:
      'Installable from Edge as an app, with an offline screen. Same components, same system — not a stripped-down version.',
    techLabel: '04 — My role',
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
        b: 'Tokens, components, states, 29 numbered animations validated one by one in a lab.',
      },
      {
        t: 'Build the front end',
        b: 'Develop the full interface in React and TypeScript, screens and nebula engine included.',
      },
    ],
    systemeLabel: '05 — The design system',
    systemeTitle: ['A complete system, ', 'documented to hold without me.'],
    systemeP:
      'A design system is only worth something if someone else can use it without asking me. Every component has a status and a documentation page, every value is a token, and every rule is held by a test that breaks CI when you cross it.',
    systemeCards: [
      {
        n: '53',
        t: 'documented components',
        b: '52 stable, one deprecated and flagged as such. Status, variants, states and real usage: each one has its page.',
      },
      {
        n: '202',
        t: 'design tokens',
        b: 'Colour, space, radius, shadow, type, duration. No hard-coded value inside a component — a hygiene test checks it.',
      },
      {
        n: '29',
        t: 'numbered animations',
        b: 'From M01, the home screen entrance, to M29. Each with its duration, its curve and its pattern, validated in a lab before being coded.',
      },
      {
        n: '524',
        t: 'test files',
        b: 'Tokens, components, states, contrast, reduced motion. The system is held by its tests, not by my memory.',
      },
      {
        n: '10',
        t: 'brand moods',
        b: 'One per business unit, assigned and not editable. Palettes interpolate channel by channel from one mood to the next.',
      },
      {
        n: '6',
        t: 'message typefaces',
        b: 'Including Atkinson Hyperlegible, drawn for dyslexia and low vision. Up to the reader, along with size and line height.',
      },
    ],
    ambiancesTitle: 'Ten moods, one per business unit',
    ambiancesP:
      'People recognise theirs without having to pick it. The interface itself never moves — only Talia changes colour, here as the page scrolls.',
    a11yTitle: ['Accessible by default, ', 'not as a retrofit.'],
    a11yP:
      'WCAG 2.2 level AA and RGAA 4.1 — held by automated tests, not by good intentions at the end of the project.',
    a11yList: [
      {
        t: 'Contrast',
        b: 'Every text/background pair is checked by a test, across all three themes — light, dark and system. A token dropping below 4.5:1 fails CI.',
      },
      {
        t: 'Keyboard',
        b: 'The whole product works without a mouse. Visible focus ring everywhere, tab order checked screen by screen, shortcuts documented.',
      },
      {
        t: 'Screen readers',
        b: 'Named regions, announced states, an answer in progress flagged then announced once complete — not word by word.',
      },
      {
        t: 'Reading',
        b: 'Six message typefaces, adjustable size and line height, theme of your choice. Preferences follow you from one session to the next.',
      },
      {
        t: 'Motion',
        b: 'Each of the 29 animations has its reduced variant. Under reduced motion the nebula settles without stirring — on this page too.',
      },
    ],
  },
};

/* Repères de la nébuleuse, exprimés DANS LA FENÊTRE et non dans la page :
   tant qu'on reste dans une section, la cible ne bouge pas d'un pixel — c'est
   le texte qui défile. Au changement de section, le ressort de TaliaNebula
   l'emmène doucement au repère suivant. */
type Stage = {
  /** Centre, en fraction de la fenêtre. 0 = centre, −0,5 = bord gauche. */
  x: number;
  /** Idem en hauteur, positif vers le haut. */
  y: number;
  /** Rayon en px, déduit de la fenêtre. */
  r: (vw: number, vh: number) => number;
  density: number;
  gather: number;
  opacity: number;
};

const clamp = (min: number, v: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Échelle de la nébuleuse dans le produit (jeton --hero-anchor-size). */
const produitScale = (vw: number) => clamp(63, vw * 0.0625, 90);
/** Taille « en passant » : présente, jamais encombrante. */
const asideScale = (vw: number) => clamp(70, vw * 0.07, 104);

const STAGES: Record<string, Stage> = {
  hero: {
    x: 0,
    y: 0.1,
    r: produitScale,
    density: 1.05,
    gather: 1,
    opacity: 1,
  },
  manifeste: {
    x: 0.34,
    y: -0.03,
    r: asideScale,
    density: 1.05,
    gather: 1,
    opacity: 0.75,
  },
  nebuleuse: {
    x: 0.25,
    y: 0,
    r: (vw, vh) => clamp(96, Math.min(vw * 0.13, vh * 0.24), 190),
    density: 1.05,
    gather: 1,
    opacity: 1,
  },
  // Les captures : la nébuleuse passe en énorme, déborde à gauche, et ne
  // bouge plus pendant que les écrans s'empilent à droite.
  ecrans: {
    x: -0.42,
    y: 0,
    r: (vw, vh) => Math.max(vw * 0.38, vh * 0.52),
    density: 1.05,
    gather: 1,
    opacity: 0.9,
  },
  technique: {
    x: 0.36,
    y: 0.12,
    r: asideScale,
    density: 0.8,
    gather: 1,
    opacity: 0.5,
  },
  // Fin de page : les particules repartent dans toute la scène.
  systeme: {
    x: 0,
    y: 0,
    r: (vw, vh) => Math.min(vh * 0.52, vw * 0.44),
    density: 1.05,
    gather: 0.12,
    opacity: 0.32,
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

  /* Un seul passage au scroll : il choisit l'étape active (la section qui
     contient le centre de l'écran), pose le repère de la nébuleuse dans la
     fenêtre, et fait défiler les dix ambiances sur la hauteur de la page. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;

    function read() {
      const r = rootRef.current;
      if (!r) return;
      const vw = innerWidth;
      const vh = innerHeight;
      const mid = vh / 2;
      const sections = Array.from(
        r.querySelectorAll<HTMLElement>('[data-stage]'),
      );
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
      const key = best?.dataset.stage ?? 'hero';
      const stage = STAGES[key] ?? STAGES.hero;
      // Sur mobile la nébuleuse géante passe derrière les cartes : à pleine
      // intensité elle rendrait les titres de section illisibles.
      const narrow = vw < 860;
      setOpacity(narrow && key === 'ecrans' ? 0.5 : stage.opacity);
      neb.current?.target({
        x: stage.x * vw,
        y: stage.y * vh,
        r: stage.r(vw, vh),
        density: stage.density,
        gather: stage.gather,
      });

      // Les dix ambiances se succèdent sur la hauteur de la page : une seule
      // app, dix couleurs — montré plutôt que raconté.
      const doc = document.body;
      const span = Math.max(1, doc.scrollHeight - vh);
      const n = AMBIANCE_NAMES.length;
      const pick = clamp(0, Math.floor((doc.scrollTop / span) * n), n - 1);
      if (pick !== ambianceRef.current) {
        ambianceRef.current = pick;
        setAmbiance(pick);
        neb.current?.ambiance(AMBIANCE_NAMES[pick], 900);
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
      </section>

      {/* 03 : les écrans s'empilent à droite, la nébuleuse tient la gauche. */}
      <section className="t-sec t-produit" data-stage="ecrans">
        <div className="t-prod-head">
          <span className="t-label">{t.produitLabel}</span>
          <h2 className="t-lead">
            {t.produitTitle[0]}
            <em>{t.produitTitle[1]}</em>
          </h2>
        </div>
        <div className="t-stack">
          {SCREENS.map((s, i) => {
            const c = t.screens[s.id];
            return (
              <figure
                className="t-card"
                key={s.id}
                style={{ '--i': i } as React.CSSProperties}
              >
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
          <figure
            className="t-card t-card-mob"
            style={{ '--i': SCREENS.length } as React.CSSProperties}
          >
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
            <figcaption>
              <strong>{t.mobileTitle}</strong>
              <span>{t.mobileNote}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="t-sec t-tech" data-stage="technique">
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
        <h2 className="t-lead t-lead-wide">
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

        {/* Les dix ambiances, en une ligne : l'essentiel sans la place. */}
        <div className="t-amb">
          <h3>{t.ambiancesTitle}</h3>
          <p>{t.ambiancesP}</p>
          <ul className="t-amb-strip">
            {AMBIANCE_NAMES.map((name, i) => (
              <li
                className={`t-amb-chip${i === ambiance ? ' on' : ''}`}
                key={name}
              >
                <span className="t-amb-dots" aria-hidden="true">
                  {AMBIANCES[name].nebula.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                {AMBIANCES[name].label}
              </li>
            ))}
          </ul>
        </div>

        <div className="t-a11y">
          <div className="t-a11y-head">
            <h3>
              {t.a11yTitle[0]}
              <em>{t.a11yTitle[1]}</em>
            </h3>
            <p>{t.a11yP}</p>
          </div>
          <dl className="t-a11y-list">
            {t.a11yList.map((c) => (
              <div key={c.t}>
                <dt>{c.t}</dt>
                <dd>{c.b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <ContactFooter />
    </div>
  );
}
