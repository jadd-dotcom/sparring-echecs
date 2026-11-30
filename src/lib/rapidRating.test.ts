// Classement Rapid et paliers (P2-13) : position sur les paliers, dernière partie Rapid importée, écart sur 30 jours.
import { describe, expect, it } from 'vitest';
import type { Game } from '../db';
import { DAY_MS, milestoneProgress, RAPID_MILESTONES, rapidPoints, rapidSummary } from './rapidRating';

const NOW = Date.UTC(2026, 10, 30, 12);
let id = 0;
const g = (timeClass: string | undefined, rating: number | undefined, daysAgo: number, extra: Partial<Game> = {}): Game => ({
  id: ++id, source: 'chesscom', date: NOW - daysAgo * DAY_MS, myColor: 'w', startFen: 's', uci: [], san: [], result: '1-0', score: 1,
  termination: 'Abandon', ext: { site: 'chess.com', ...(timeClass ? { timeClass } : {}), me: { name: 'moi', rating }, opp: { name: 'x', rating: 500 } },
  ...extra,
});

describe('paliers', () => {
  it('liste des paliers du projet', () => {
    expect(RAPID_MILESTONES).toEqual([500, 800, 1000, 1200, 1500, 1800]);
  });
  it('sous 500 : aucun palier précédent, prochain 500, part du chemin non définie, 10 points restants', () => {
    expect(milestoneProgress(490)).toEqual({ rating: 490, previous: null, next: 500, progress: null, pointsToNext: 10, reached: [] });
  });
  it('exactement sur un palier : atteint, part du chemin 0', () => {
    expect(milestoneProgress(500)).toEqual({ rating: 500, previous: 500, next: 800, progress: 0, pointsToNext: 300, reached: [500] });
    expect(milestoneProgress(1200)).toMatchObject({ previous: 1200, next: 1500, progress: 0, reached: [500, 800, 1000, 1200] });
  });
  it('entre deux paliers : part du chemin parcourue', () => {
    expect(milestoneProgress(650)).toMatchObject({ previous: 500, next: 800, progress: 0.5, pointsToNext: 150, reached: [500] });
    expect(milestoneProgress(1100).progress).toBeCloseTo(0.5);
  });
  it('à 1 800 et plus : tous atteints, pas de prochain palier', () => {
    for (const r of [1800, 2100]) expect(milestoneProgress(r)).toEqual({ rating: r, previous: 1800, next: null, progress: null, pointsToNext: null, reached: [...RAPID_MILESTONES] });
  });
});

describe('dernière partie Rapid importée', () => {
  it('aucune partie Rapid : aucune donnée (pas de valeur par défaut)', () => {
    expect(rapidSummary([], NOW)).toEqual({ status: 'none' });
  });
  it('parties Blitz, Bullet, Daily, PGN collé sans cadence, partie contre Maia : aucune donnée', () => {
    const games = [g('blitz', 600, 1), g('bullet', 550, 2), g('daily', 700, 3), g(undefined, 480, 4), g('rapid', undefined, 5),
      { ...g('rapid', 900, 1), source: 'app' as const }];
    expect(rapidSummary(games, NOW)).toEqual({ status: 'none' });
  });
  it('la plus récente par date de partie, pas par ordre d’enregistrement ; les Blitz plus récentes sont ignorées', () => {
    const games = [g('rapid', 495, 1), g('rapid', 480, 10), g('blitz', 700, 0)];
    games.push(g('rapid', 470, 20));   // enregistrée en dernier, mais plus ancienne
    const s = rapidSummary(games, NOW);
    expect(s).toMatchObject({ status: 'ok', latest: { rating: 495, date: NOW - DAY_MS }, milestones: { previous: null, next: 500, pointsToNext: 5 } });
  });
  it('plusieurs parties le même jour : la plus tardive dans la journée ; même instant : la dernière enregistrée', () => {
    const morning = g('rapid', 488, 0.5);
    const evening = g('rapid', 503, 0.1);
    expect(rapidSummary([evening, morning], NOW)).toMatchObject({ status: 'ok', latest: { rating: 503 } });
    const a = g('rapid', 490, 0.2), b = g('rapid', 497, 0.2);
    expect(rapidPoints([b, a])[0]).toMatchObject({ rating: 497, gameId: b.id });
  });
});

describe('écart sur 30 jours', () => {
  it('écart avec le dernier classement mesuré au plus tard il y a 30 jours', () => {
    const s = rapidSummary([g('rapid', 512, 1), g('rapid', 470, 31), g('rapid', 455, 45), g('rapid', 500, 10)], NOW);
    expect(s).toMatchObject({ status: 'ok', change30d: { delta: 42, from: { rating: 470 }, days: 30 } });
  });
  it('pas de partie Rapid vieille de 30 jours : non disponible (null)', () => {
    expect(rapidSummary([g('rapid', 512, 1), g('rapid', 470, 29)], NOW)).toMatchObject({ status: 'ok', change30d: null });
  });
  it('aucune partie depuis plus de 30 jours : écart 0 (le classement n’a pas bougé)', () => {
    expect(rapidSummary([g('rapid', 490, 40)], NOW)).toMatchObject({ status: 'ok', change30d: { delta: 0 } });
  });
});
