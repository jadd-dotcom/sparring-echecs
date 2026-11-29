// File de révision réelle (IndexedDB simulée) : plafond, ordre « plus récemment dues d'abord », 2 places pour de nouvelles
// positions de répertoire, drill d'une ouverture, plafond « sans limite » (P2-08).
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, DUE_NEW, type Card } from './db';
import { reviewCounts, reviewQueue } from './openings';
import { addDays, dayKey } from './lib/srs';

const today = dayKey();
let n = 0;
const mistake = (daysLate: number): Card => ({
  kind: 'mistake', gameId: 0, source: 'app', fen: `f${++n}`, myColor: 'w', playedUci: 'a', playedSan: 'a', bestUci: 'b', bestSan: 'b',
  wpBefore: 50, drop: 30, severity: 'blunder', step: 1, due: addDays(today, -daysLate), createdAt: n, attempts: [],
});
const drill = (openingId: string, order: number, due = DUE_NEW): Card => ({
  kind: 'drill', gameId: 0, source: 'app', fen: `d${++n}`, myColor: 'w', playedUci: '', playedSan: '', bestUci: 'e2e4', bestSan: 'e4',
  wpBefore: 0, drop: 0, severity: 'ok', step: 0, due, createdAt: n, attempts: [], openingId, key: `${openingId}-${order}`, order,
});
const isNew = (c: Card) => c.due === DUE_NEW;

beforeEach(async () => {
  await Promise.all([db.cards.clear(), db.meta.clear(), db.openings.clear()]);
  await db.meta.put({ key: 'reviseCap', value: 15 });
});

describe('file de révision', () => {
  it('pile de 30 cartes échues et nouvelles positions : 13 cartes échues (les plus récemment dues) + 2 nouvelles positions', async () => {
    await db.cards.bulkAdd([...Array.from({ length: 30 }, (_, i) => mistake(i)), drill('london', 1), drill('london', 2), drill('g6', 1)]);
    const q = await reviewQueue();
    expect(q).toHaveLength(15);
    expect(q.filter(isNew)).toHaveLength(2);
    expect(q.filter((c) => !isNew(c)).map((c) => c.due)).toEqual(Array.from({ length: 13 }, (_, i) => addDays(today, -i)));
    // à tour de rôle entre les ouvertures : une position de chacune
    expect(q.filter(isNew).map((c) => c.openingId).sort()).toEqual(['g6', 'london']);
    expect(await reviewCounts()).toMatchObject({ today: 15, waiting: 33 - 15 });
  });
  it('déjà 2 nouvelles positions présentées aujourd’hui : plus de place réservée', async () => {
    await db.meta.put({ key: 'drillIntroduced', value: { day: today, count: 2 } });
    await db.cards.bulkAdd([...Array.from({ length: 30 }, (_, i) => mistake(i)), drill('london', 1)]);
    expect((await reviewQueue()).filter(isNew)).toHaveLength(0);
  });
  it('une seule nouvelle position disponible ; aucune : toutes les places aux cartes échues', async () => {
    await db.cards.bulkAdd([...Array.from({ length: 30 }, (_, i) => mistake(i)), drill('london', 1)]);
    let q = await reviewQueue();
    expect([q.length, q.filter(isNew).length]).toEqual([15, 1]);
    await db.cards.filter(isNew).delete();
    q = await reviewQueue();
    expect([q.length, q.filter(isNew).length]).toEqual([15, 0]);
  });
  it('plafond atteint (15 cartes déjà revues aujourd’hui) : rien de plus ; file vide : rien', async () => {
    expect(await reviewQueue()).toEqual([]);
    const done = Array.from({ length: 15 }, () => ({ ...mistake(-3), attempts: [{ date: Date.now(), uci: 'b', ok: true }] }));
    await db.cards.bulkAdd([...done, ...Array.from({ length: 5 }, (_, i) => mistake(i)), drill('london', 1)]);
    expect(await reviewQueue()).toEqual([]);
  });
  it('sans limite : toutes les cartes échues, puis les nouvelles positions du jour (comme avant)', async () => {
    await db.meta.put({ key: 'reviseCap', value: 0 });
    await db.cards.bulkAdd([...Array.from({ length: 30 }, (_, i) => mistake(i)), drill('london', 1), drill('london', 2)]);
    const q = await reviewQueue();
    expect(q).toHaveLength(32);
    expect(q.slice(-2).every(isNew)).toBe(true);
    expect((await reviewCounts()).waiting).toBe(0);
  });
  it('drill d’une ouverture : sans plafond, les plus récemment dues d’abord, puis les nouvelles dans l’ordre d’apprentissage', async () => {
    await db.cards.bulkAdd([drill('london', 3, addDays(today, -9)), drill('london', 4, addDays(today, -1)), drill('london', 2), drill('london', 1),
      drill('g6', 1, addDays(today, -2))]);
    const q = await reviewQueue('london');
    expect(q.map((c) => c.key)).toEqual(['london-4', 'london-3', 'london-1', 'london-2']);
  });
});
