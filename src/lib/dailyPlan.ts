// Plan du jour (fonctions pures) : plafond de la révision (10 / 15 / 25 / sans limite) avec priorités — d'abord les
// cartes des motifs de mon objectif, puis « Lis la menace », puis le reste ; à rang égal, les cartes devenues dues le plus
// récemment d'abord —, 2 places par jour pour de nouvelles positions de répertoire, et les 5 étapes de la séance du jour
// (échauffement, un piège, Lis la menace, révision, une partie contre Maia). Les cartes en retard de plus de 30 jours
// sont mises de côté et ne reviennent que les jours où il reste de la place (P2-17, D-019).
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

/** Échéance dépassée de plus de 30 jours. Une nouvelle position de répertoire jamais présentée ne l'est jamais. */
export const isLongOverdue = (c: Pick<Card, 'due'>, today: string) => !isFresh(c) && c.due < addDays(today, -DORMANT_AFTER_DAYS);

/** Carte mise de côté (`dormantAt` renseigné). */
export const isDormant = (c: Pick<Card, 'dormantAt'>) => typeof c.dormantAt === 'number';

/**
 * Mises à jour du jour : `mark` = cartes à mettre de côté (retard de plus de 30 jours, pas encore marquées) ; `wake` =
 * cartes marquées qui ne sont plus en retard de plus de 30 jours (révisées entre-temps, par exemple par une version
 * précédente de l'appli qui ignore `dormantAt`) : on efface leur marque.
 */
export function dormancyChanges<T extends Pick<Card, 'due' | 'dormantAt'>>(cards: T[], today: string): { mark: T[]; wake: T[] } {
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

/** Nouvelles positions de répertoire réservées chaque jour sous le plafond, même quand des cartes échues attendent. */
export const RESERVED_NEW_DRILL = 2;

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

/**
 * Cartes du jour sous le plafond `left` : `reserve` places vont d'abord aux nouvelles positions de répertoire (s'il y en
 * a), le reste aux cartes échues dans l'ordre de priorité, puis les places libres aux cartes mises de côté (retour,
 * P2-17), puis encore aux nouvelles positions. Sans limite (`left` = Infinity) : toutes les cartes, comme avant.
 */
export function takeToday<T>(all: T[], left: number, reserve: number, isNew: (c: T) => boolean, dormant: (c: T) => boolean = () => false): T[] {
  if (left === Infinity) return all;
  const fresh = all.filter(isNew);
  const due = all.filter((c) => !isNew(c) && !dormant(c));
  const back = all.filter((c) => !isNew(c) && dormant(c));
  const kept = Math.max(0, Math.min(reserve, fresh.length, left));
  const nDue = Math.min(due.length, left - kept);
  const nBack = Math.min(back.length, left - kept - nDue);
  const nFresh = Math.min(fresh.length, left - nDue - nBack);
  return [...due.slice(0, nDue), ...back.slice(0, nBack), ...fresh.slice(0, nFresh)];
}

/**
 * Cartes du jour (déjà triées par priorité) : celles que permet le plafond `left`, dont `reserveNew` nouvelles positions
 * de répertoire. L'étape « Lis la menace » en prend au plus 5 (moins celles déjà revues aujourd'hui) ; la Révision a les
 * autres, sans recompter ces positions. Le reste attend les jours suivants : `waiting` (« en attente ») sans les cartes
 * mises de côté, comptées à part dans `dormant`.
 */
export function splitToday<T extends Pick<Card, 'kind' | 'dormantAt'>>(all: T[], left: number, threatDoneToday: number, reserveNew = 0,
  isNew: (c: T) => boolean = (c) => (c as { due?: string }).due === FRESH_DUE): { threat: T[]; revise: T[]; waiting: number; dormant: number } {
  const today = takeToday(all, left, reserveNew, isNew, isDormant);
  const threat = today.filter((c) => c.kind === 'threat').slice(0, Math.max(0, THREAT_STEP_MAX - threatDoneToday));
  const inThreat = new Set(threat);
  const taken = new Set(today);
  const rest = all.filter((c) => !taken.has(c));
  const dormant = rest.filter((c) => !isNew(c) && isDormant(c)).length;
  return { threat, revise: today.filter((c) => !inThreat.has(c)), waiting: rest.length - dormant, dormant };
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
