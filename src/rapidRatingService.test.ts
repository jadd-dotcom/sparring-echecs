// Chargeur du classement Rapid (IndexedDB simulée) : lit les parties importées, sans valeur par défaut (P2-13).
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, type Game } from './db';
import { loadRapidSummary } from './rapidRatingService';

const NOW = Date.UTC(2026, 10, 30, 12);
const g = (source: Game['source'], timeClass: string | undefined, rating: number, daysAgo: number): Game => ({
  source, date: NOW - daysAgo * 86_400_000, myColor: 'w', startFen: 's', uci: [], san: [], result: '1-0', score: 1, termination: 'Abandon',
  ...(source === 'chesscom' ? { ext: { site: 'chess.com' as const, ...(timeClass ? { timeClass } : {}), me: { name: 'moi', rating }, opp: { name: 'x' } } } : {}),
});

beforeEach(async () => { await db.games.clear(); });

describe('loadRapidSummary', () => {
  it('base vide, ou parties Maia et Blitz seulement : aucune donnée', async () => {
    expect(await loadRapidSummary(NOW)).toEqual({ status: 'none' });
    await db.games.bulkAdd([g('app', undefined, 900, 1), g('chesscom', 'blitz', 640, 1)]);
    expect(await loadRapidSummary(NOW)).toEqual({ status: 'none' });
  });
  it('dernière partie Rapid importée, sa date et l’écart sur 30 jours', async () => {
    await db.games.bulkAdd([g('chesscom', 'rapid', 470, 35), g('app', undefined, 900, 0), g('chesscom', 'rapid', 491, 2), g('chesscom', 'blitz', 640, 0)]);
    const s = await loadRapidSummary(NOW);
    expect(s).toMatchObject({ status: 'ok', latest: { rating: 491, date: NOW - 2 * 86_400_000 }, milestones: { previous: null, next: 500 }, change30d: { delta: 21 } });
  });
});
