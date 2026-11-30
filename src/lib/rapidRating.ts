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

/** Écart sur 30 jours : classement actuel moins le dernier classement mesuré au plus tard il y a 30 jours. */
export interface RapidChange { delta: number; from: RapidPoint; days: number }

export type RapidSummary =
  | { status: 'none' }
  | { status: 'ok'; latest: RapidPoint; milestones: MilestoneProgress; change30d: RapidChange | null };

/**
 * Résumé pour l'écran Aujourd'hui : dernier classement Rapid importé (partie la plus récente par date de partie), sa
 * position sur les paliers, et l'écart avec le classement d'il y a 30 jours (null : aucune partie Rapid aussi ancienne).
 * Sans partie Rapid : `{ status: 'none' }`, jamais une valeur par défaut.
 */
export function rapidSummary(games: Pick<Game, 'id' | 'source' | 'ext' | 'date'>[], now = Date.now(), days = 30): RapidSummary {
  const points = rapidPoints(games);
  if (!points.length) return { status: 'none' };
  const latest = points[0];
  const from = points.find((p) => p.date <= now - days * DAY_MS);
  return {
    status: 'ok', latest, milestones: milestoneProgress(latest.rating),
    change30d: from ? { delta: latest.rating - from.rating, from, days } : null,
  };
}
