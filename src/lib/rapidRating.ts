// Classement Chess.com Rapid du joueur et paliers du projet (fonctions pures, sans affichage). Le classement vient des
// parties Rapid importées de Chess.com (Game.ext.me.rating) ; il n'a rien à voir avec le niveau de l'appli (échelle Maia).
import type { Game } from '../db';

/** Paliers du projet, du premier objectif (500) à la cible à terme (1 800). */
export const RAPID_MILESTONES = [500, 800, 1000, 1200, 1500, 1800] as const;

export interface MilestoneProgress {
  /** Classement de départ du calcul. */
  rating: number;
  /** Dernier palier atteint (classement ≥ palier) ; null sous 500. */
  previous: number | null;
  /** Prochain palier ; null à 1 800 et plus. */
  next: number | null;
  /** Part du chemin entre `previous` et `next`, de 0 à 1 ; null s'il manque l'un des deux (sous 500, ou 1 800 et plus). */
  progress: number | null;
  /** Points restants jusqu'à `next` ; null à 1 800 et plus. */
  pointsToNext: number | null;
  /** Paliers atteints, du plus bas au plus haut (vide sous 500). */
  reached: number[];
}

/** Position d'un classement sur les paliers. Un classement égal à un palier l'a atteint. */
export function milestoneProgress(rating: number, milestones: readonly number[] = RAPID_MILESTONES): MilestoneProgress {
  const reached = milestones.filter((m) => rating >= m);
  const previous = reached.length ? reached[reached.length - 1] : null;
  const next = milestones.find((m) => m > rating) ?? null;
  const progress = previous !== null && next !== null ? (rating - previous) / (next - previous) : null;
  return { rating, previous, next, progress, pointsToNext: next !== null ? next - rating : null, reached };
}

/** Une mesure du classement Rapid : la partie importée d'où il vient. */
export interface RapidPoint { rating: number; date: number; gameId: number }

/** Partie Rapid importée de Chess.com, avec un classement (les parties Blitz, Bullet, Daily et les PGN collés sans cadence sont exclues). */
export function isRapidWithRating(g: Pick<Game, 'source' | 'ext'>): boolean {
  return g.source === 'chesscom' && g.ext?.timeClass === 'rapid' && typeof g.ext.me.rating === 'number';
}

/** Mesures Rapid, de la plus récente à la plus ancienne (même date : la plus récemment enregistrée d'abord). */
export function rapidPoints(games: Pick<Game, 'id' | 'source' | 'ext' | 'date'>[]): RapidPoint[] {
  return games.filter(isRapidWithRating)
    .map((g) => ({ rating: g.ext!.me.rating!, date: g.date, gameId: g.id ?? 0 }))
    .sort((a, b) => b.date - a.date || b.gameId - a.gameId);
}

export const DAY_MS = 86_400_000;

/**
 * Fenêtre du point de comparaison de l'évolution « sur 30 jours » (P2-16) : une partie Rapid jouée entre 21 et 45 jours
 * avant aujourd'hui, la plus proche de 30 jours. Plus récente, l'écart ne couvrirait que quelques semaines ; plus ancienne,
 * il couvrirait plusieurs mois. Hors de la fenêtre : non disponible.
 */
export const RAPID_CHANGE_WINDOW = { min: 21, target: 30, max: 45 } as const;

/** Évolution : classement actuel moins celui du point de comparaison, et l'âge réel de ce point. */
export interface RapidChange {
  delta: number;
  /** Partie de comparaison (sa date réelle est `from.date`). */
  from: RapidPoint;
  /** Jours réels entre la partie de comparaison et aujourd'hui (arrondis), entre 21 et 45. */
  days: number;
}

export type RapidSummary =
  | { status: 'none' }
  | { status: 'ok'; latest: RapidPoint; milestones: MilestoneProgress; change30d: RapidChange | null };

/**
 * Point de comparaison : parmi les parties Rapid autres que la plus récente, celle dont l'âge (en jours, à `now`) est dans
 * la fenêtre [21, 45] et le plus proche de 30 ; à égalité, la plus ancienne. Aucune : null.
 */
export function comparisonPoint(points: RapidPoint[], now: number, w: { min: number; target: number; max: number } = RAPID_CHANGE_WINDOW): RapidPoint | null {
  const age = (p: RapidPoint) => (now - p.date) / DAY_MS;
  const inWindow = points.slice(1).filter((p) => age(p) >= w.min && age(p) <= w.max);
  inWindow.sort((a, b) => Math.abs(age(a) - w.target) - Math.abs(age(b) - w.target) || a.date - b.date);
  return inWindow[0] ?? null;
}

/**
 * Résumé pour l'écran Aujourd'hui : dernier classement Rapid importé (partie la plus récente par date de partie), sa
 * position sur les paliers, et l'évolution depuis une partie jouée il y a environ 30 jours (fenêtre RAPID_CHANGE_WINDOW ;
 * null hors fenêtre). Sans partie Rapid : `{ status: 'none' }`, jamais une valeur par défaut.
 */
export function rapidSummary(games: Pick<Game, 'id' | 'source' | 'ext' | 'date'>[], now = Date.now()): RapidSummary {
  const points = rapidPoints(games);
  if (!points.length) return { status: 'none' };
  const latest = points[0];
  const from = comparisonPoint(points, now);
  return {
    status: 'ok', latest, milestones: milestoneProgress(latest.rating),
    change30d: from ? { delta: latest.rating - from.rating, from, days: Math.round((now - from.date) / DAY_MS) } : null,
  };
}
