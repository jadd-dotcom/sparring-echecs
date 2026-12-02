// Plan du jour (fonctions pures) : plafond de la révision (10 / 15 / 25 / sans limite). Dans le plafond : 1 gaffe nouvelle
// et 1 position de répertoire nouvelle garanties, puis les révisions par priorité — d'abord les cartes des motifs de mon
// objectif, puis « Lis la menace », puis le reste ; à rang égal, les cartes devenues dues le plus récemment d'abord —, puis
// d'autres nouvelles jusqu'à 3 par jour (2 gaffes, 1 position), puis les cartes mises de côté (P2-19, D-020). Les cartes
// déjà tentées en retard de plus de 30 jours sont mises de côté (P2-17, D-019). Et les 5 étapes de la séance du jour
// (échauffement, un piège, Lis la menace, révision, une partie contre Maia).
import type { Card } from '../db';
import { addDays, dayKey } from './srs';
import type { Motif } from './report/motifs';

export const REVISE_CAPS = [10, 15, 25, 0] as const;      // 0 = sans limite
export const DEFAULT_REVISE_CAP = 15;

/** Cartes déjà revues aujourd'hui (au moins une tentative datée d'aujourd'hui). */
export function reviewedToday(cards: Pick<Card, 'attempts'>[], today = dayKey()): number {
  return cards.filter((c) => c.attempts.some((a) => dayKey(new Date(a.date)) === today)).length;
}

/** Nouvelle position de répertoire pas encore présentée : même valeur que `DUE_NEW` (src/db.ts), vérifiée par un test. */
export const FRESH_DUE = 'new';
const isFresh = (c: Pick<Card, 'due'>) => c.due === FRESH_DUE;

// ---------------------------------------------------------------- mise de côté (P2-17, D-019)

/** Retard au-delà duquel une carte est mise de côté : plus de 30 jours (30 jours exactement : non). */
export const DORMANT_AFTER_DAYS = 30;

/**
 * Carte déjà tentée dont l'échéance est dépassée de plus de 30 jours. Une carte jamais tentée (gaffe nouvelle, nouvelle
 * position de répertoire, position apprise en leçon) n'est jamais mise de côté (P2-19).
 */
export const isLongOverdue = (c: Pick<Card, 'due' | 'attempts'>, today: string) =>
  !isFresh(c) && c.attempts.length > 0 && c.due < addDays(today, -DORMANT_AFTER_DAYS);

/** Carte mise de côté (`dormantAt` renseigné). */
export const isDormant = (c: Pick<Card, 'dormantAt'>) => typeof c.dormantAt === 'number';

/**
 * Mises à jour du jour : `mark` = cartes à mettre de côté (retard de plus de 30 jours, pas encore marquées) ; `wake` =
 * cartes marquées qui ne sont plus en retard de plus de 30 jours (révisées entre-temps, par exemple par une version
 * précédente de l'appli qui ignore `dormantAt`) : on efface leur marque.
 */
export function dormancyChanges<T extends Pick<Card, 'due' | 'dormantAt' | 'attempts'>>(cards: T[], today: string): { mark: T[]; wake: T[] } {
  return {
    mark: cards.filter((c) => !isDormant(c) && isLongOverdue(c, today)),
    wake: cards.filter((c) => isDormant(c) && !isLongOverdue(c, today)),
  };
}

/**
 * À rang égal : les cartes devenues dues le plus récemment d'abord (échéance la plus récente, puis création la plus
 * récente). Ce sont celles qu'on peut encore retenir ; les plus en retard, souvent oubliées, passent après (P2-08 ;
 * simulation : docs/technical/MODELE-MAITRISE.md, § 4.4).
 */
export const byRecentDue = (a: Pick<Card, 'due' | 'createdAt'>, b: Pick<Card, 'due' | 'createdAt'>) =>
  b.due.localeCompare(a.due) || b.createdAt - a.createdAt;

/**
 * Ordre de la révision : 0 = carte d'erreur d'un motif de l'objectif, 1 = « Lis la menace », 2 = le reste ; à rang égal,
 * les cartes devenues dues le plus récemment d'abord. Viennent ensuite les cartes mises de côté, dans le même ordre de
 * rang, et à rang égal les plus récemment mises de côté d'abord. Les nouvelles positions de répertoire (pas encore
 * présentées) viennent en dernier, dans l'ordre reçu.
 */
export function prioritize<T extends Pick<Card, 'kind' | 'due' | 'createdAt' | 'dormantAt'>>(cards: T[], motifOf: (c: T) => Motif | undefined, goalMotifs: Motif[]): T[] {
  const rank = (c: T) => {
    const m = motifOf(c);
    if ((c.kind ?? 'mistake') === 'mistake' && m && goalMotifs.includes(m)) return 0;
    if (c.kind === 'threat') return 1;
    return 2;
  };
  const fresh = cards.filter(isFresh);
  const due = cards.filter((c) => !isFresh(c) && !isDormant(c));
  const dormant = cards.filter((c) => !isFresh(c) && isDormant(c));
  return [
    ...due.sort((a, b) => rank(a) - rank(b) || byRecentDue(a, b)),
    ...dormant.sort((a, b) => rank(a) - rank(b) || b.dormantAt! - a.dormantAt! || byRecentDue(a, b)),
    ...fresh,
  ];
}

/**
 * Nouvelles positions à présenter : à tour de rôle entre les ouvertures (une position de chacune, puis on recommence),
 * chacune dans son ordre d'apprentissage ; d'abord l'ouverture qui a le moins de positions déjà présentées. Ainsi les deux
 * places réservées ne vont pas toutes à la même ouverture, et une ouverture en retard rattrape les autres.
 */
export function interleaveFresh<T extends Pick<Card, 'openingId' | 'order'>>(fresh: T[], introduced: Record<string, number>): T[] {
  const groups = new Map<string, T[]>();
  for (const c of fresh) { const k = c.openingId ?? ''; groups.set(k, [...(groups.get(k) ?? []), c]); }
  const order = [...groups.keys()].sort((a, b) => (introduced[a] ?? 0) - (introduced[b] ?? 0) || a.localeCompare(b));
  const queues = order.map((k) => [...groups.get(k)!].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
  const out: T[] = [];
  for (let i = 0; out.length < fresh.length; i++) for (const q of queues) if (i < q.length) out.push(q[i]);
  return out;
}

/** Cartes permises aujourd'hui : plafond moins celles déjà revues (0 = sans limite). */
export const allowance = (cap: number, done: number) => (cap === 0 ? Infinity : Math.max(0, cap - done));

/** Étape « Lis la menace » de la séance : au plus 5 positions par jour. */
export const THREAT_STEP_MAX = 5;

// ---------------------------------------------------------------- nouvelles cartes (P2-19, D-020)

/** Nouvelles cartes par jour sous le plafond : 2 gaffes et 1 position de répertoire, 3 au plus. */
export const DAILY_NEW = { blunder: 2, drill: 1 } as const;
/** Nouvelles garanties chaque jour, même quand les révisions rempliraient le plafond. */
export const GUARANTEED_NEW = { blunder: 1, drill: 1 } as const;

/** Carte de gaffe (carte d'erreur d'une partie) jamais tentée : une « nouvelle », en réserve. */
export const isFreshBlunder = (c: Pick<Card, 'kind' | 'attempts'>) => (c.kind ?? 'mistake') === 'mistake' && c.attempts.length === 0;
/** Nouvelle position de répertoire, jamais présentée. */
export const isFreshDrill = (c: Pick<Card, 'due'>) => isFresh(c);
/** Carte nouvelle (gaffe jamais tentée ou position jamais présentée) : elle n'est jamais une révision. */
export const isNewCard = (c: Pick<Card, 'kind' | 'attempts' | 'due'>) => isFreshDrill(c) || isFreshBlunder(c);

/**
 * Gaffes nouvelles déjà présentées aujourd'hui, déduites des tentatives : cartes d'erreur dont la première tentative date
 * d'aujourd'hui (elles étaient nouvelles ce matin). Aucune clé de réglage en plus.
 */
export function blundersShownToday(cards: Pick<Card, 'kind' | 'attempts'>[], today = dayKey()): number {
  return cards.filter((c) => (c.kind ?? 'mistake') === 'mistake' && c.attempts.length > 0
    && dayKey(new Date(Math.min(...c.attempts.map((a) => a.date)))) === today).length;
}

/** Ce qu'on sait d'une gaffe nouvelle par sa partie : motif (analyse de la partie, s'il est enregistré) et date. */
export interface BlunderInfo { motif?: Motif; gameDate?: number }

/**
 * Ordre des gaffes nouvelles : les gaffes avant les simples erreurs (cartes d'avant P2-08) ; puis les motifs prioritaires
 * (objectif actif et sécurité des pièces) ; puis les parties les plus récentes ; puis la perte la plus forte ; puis la
 * carte créée le plus récemment. Sans motif connu, la carte passe après celles d'un motif prioritaire.
 */
export function orderFreshBlunders<T extends Pick<Card, 'severity' | 'drop' | 'createdAt'>>(cards: T[], info: (c: T) => BlunderInfo, priorityMotifs: readonly Motif[]): T[] {
  const key = (c: T) => {
    const i = info(c);
    return { sev: c.severity === 'blunder' ? 0 : 1, motif: i.motif && priorityMotifs.includes(i.motif) ? 0 : 1, date: i.gameDate ?? c.createdAt };
  };
  const keys = new Map(cards.map((c) => [c, key(c)]));
  return [...cards].sort((a, b) => {
    const ka = keys.get(a)!, kb = keys.get(b)!;
    return ka.sev - kb.sev || ka.motif - kb.motif || kb.date - ka.date || b.drop - a.drop || b.createdAt - a.createdAt;
  });
}

export interface DailyQueueInput<T> {
  /** Révisions échues (déjà triées par priorité), hors cartes mises de côté. */
  reviews: T[];
  /** Cartes mises de côté (triées), qui reviennent s'il reste de la place. */
  dormant: T[];
  /** Gaffes nouvelles disponibles (triées, `orderFreshBlunders`). */
  blunders: T[];
  /** Nouvelles positions de répertoire disponibles (triées, `interleaveFresh`). */
  drills: T[];
  /** Places restantes aujourd'hui sous le plafond (fini). */
  left: number;
  /** Nouvelles déjà présentées aujourd'hui. */
  shown: { blunder: number; drill: number };
}

/**
 * File du jour sous le plafond (D-020) :
 * 1. 1 gaffe nouvelle et 1 position nouvelle garanties (si la journée n'en a pas encore vu), dans les places restantes ;
 * 2. les révisions, dans l'ordre reçu ;
 * 3. s'il reste de la place, d'autres nouvelles jusqu'à 2 gaffes et 1 position dans la journée ; un type absent laisse sa
 *    place aux révisions, jamais à l'autre type ;
 * 4. s'il reste encore de la place, les cartes mises de côté.
 * Ordre de présentation : révisions, mises de côté, gaffes nouvelles, position nouvelle.
 */
export function dailyQueue<T>(q: DailyQueueInput<T>): { today: T[]; reviewsLeft: number; dormantLeft: number; newTaken: number } {
  let room = Math.max(0, q.left);
  const take = (want: number, have: number) => { const n = Math.max(0, Math.min(want, have, room)); room -= n; return n; };
  const quotaB = Math.max(0, DAILY_NEW.blunder - q.shown.blunder);
  const quotaD = Math.max(0, DAILY_NEW.drill - q.shown.drill);
  const gB = take(Math.min(quotaB, GUARANTEED_NEW.blunder - q.shown.blunder), q.blunders.length);
  const gD = take(Math.min(quotaD, GUARANTEED_NEW.drill - q.shown.drill), q.drills.length);
  const nRev = take(q.reviews.length, q.reviews.length);
  const eB = take(quotaB - gB, q.blunders.length - gB);
  const eD = take(quotaD - gD, q.drills.length - gD);
  const nBack = take(q.dormant.length, q.dormant.length);
  return {
    today: [...q.reviews.slice(0, nRev), ...q.dormant.slice(0, nBack), ...q.blunders.slice(0, gB + eB), ...q.drills.slice(0, gD + eD)],
    reviewsLeft: q.reviews.length - nRev, dormantLeft: q.dormant.length - nBack, newTaken: gB + eB + gD + eD,
  };
}

/** L'étape « Lis la menace » prend au plus 5 positions de la file du jour (moins celles déjà revues) ; la Révision a les autres. */
export function splitThreat<T extends Pick<Card, 'kind'>>(today: T[], threatDoneToday: number): { threat: T[]; revise: T[] } {
  const threat = today.filter((c) => c.kind === 'threat').slice(0, Math.max(0, THREAT_STEP_MAX - threatDoneToday));
  const inThreat = new Set(threat);
  return { threat, revise: today.filter((c) => !inThreat.has(c)) };
}

// ---------------------------------------------------------------- séance du jour

export type StepId = 'warmup' | 'trap' | 'threat' | 'revise' | 'game';

export interface StepState {
  id: StepId;
  label: string;
  /** Précision (chapitre dû, nom du piège, nombre de cartes…). */
  detail: string;
  minutes: number;
  done: boolean;
}

export interface SessionInput {
  warmupDone: boolean;
  dueChapter: number | null;
  trap: { id: string; name: string } | null;   // null : tous les pièges sont maîtrisés
  trapDone: boolean;
  threatLeft: number;
  threatDoneToday: number;
  reviseLeft: number;
  reviseDoneToday: number;
  gameToday: boolean;
}

const pl = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;

export function sessionSteps(s: SessionInput): StepState[] {
  return [
    { id: 'warmup', label: 'Échauffement échiquier', minutes: 3, done: s.warmupDone,
      detail: s.dueChapter ? `chapitre ${s.dueChapter} à revoir` : 'mes cases les plus faibles' },
    { id: 'trap', label: 'Un piège d’ouverture', minutes: 4, done: !s.trap || s.trapDone,
      detail: s.trap ? s.trap.name : 'tous les pièges sont maîtrisés' },
    { id: 'threat', label: 'Lis la menace', minutes: 5, done: s.threatLeft === 0,   // au plus 5 positions (THREAT_STEP_MAX)
      detail: s.threatLeft ? pl(s.threatLeft, 'position') : s.threatDoneToday ? 'fait' : 'rien aujourd’hui' },
    { id: 'revise', label: 'Révision', minutes: 10, done: s.reviseLeft === 0,
      detail: s.reviseLeft ? pl(s.reviseLeft, 'carte') : s.reviseDoneToday ? 'faite' : 'rien aujourd’hui' },
    { id: 'game', label: 'Une partie contre Maia', minutes: 15, done: s.gameToday, detail: s.gameToday ? 'jouée' : 'sans aide' },
  ];
}

export const nextStep = (steps: StepState[]) => steps.find((s) => !s.done) ?? null;

/** Piège du jour : un piège non maîtrisé, ceux de mes ouvertures d'abord (ordre de la liste ensuite). */
export function pickTrap<T extends { id: string; chapter: string }>(traps: T[], mastered: (id: string) => boolean): T | null {
  const order = ['mes', 'mats', 'dame'];
  const open = traps.filter((t) => !mastered(t.id));
  return [...open].sort((a, b) => order.indexOf(a.chapter) - order.indexOf(b.chapter))[0] ?? null;
}
