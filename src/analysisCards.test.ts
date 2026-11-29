// analyseGame : les cartes d'erreur d'une partie s'ajoutent ; les cartes déjà présentes (erreur, « Lis la menace », autres
// parties) ne sont ni supprimées ni modifiées (P2-08). Avant P2-08, les cartes d'erreur de la partie étaient remplacées.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, type Card } from './db';
import { addMistakeCards } from './analysis';

const card = (kind: Card['kind'] | undefined, gameId: number, step = 2, fen = 'f', playedUci = 'a'): Card => ({
  ...(kind ? { kind } : {}), gameId, source: 'app', fen, myColor: 'w', playedUci, playedSan: 'a', bestUci: 'b', bestSan: 'b',
  wpBefore: 50, drop: 30, severity: 'mistake', step, due: '2026-12-01', createdAt: 1,
  attempts: [{ date: 1, uci: 'b', ok: true }],
});

beforeEach(async () => { await db.cards.clear(); });

describe('cartes d’une partie analysée', () => {
  it('les cartes existantes restent identiques ; les nouvelles s’ajoutent ; pas de doublon pour la même position et le même coup', async () => {
    await db.cards.bulkAdd([card('mistake', 1, 3, 'f1', 'a1'), card(undefined, 1, 4, 'f2', 'a2'), card('threat', 1, 3), card('mistake', 2, 5)]);
    const before = await db.cards.toArray();
    await addMistakeCards(1, [card('mistake', 1, 0, 'f1', 'a1'), card('mistake', 1, 0, 'f9', 'a9')]);
    const after = await db.cards.toArray();
    for (const c of before) expect(after.find((x) => x.id === c.id)).toEqual(c);   // ni supprimée ni modifiée
    expect(after).toHaveLength(before.length + 1);
    expect(after.filter((c) => c.fen === 'f9')).toHaveLength(1);
    expect(after.filter((c) => c.fen === 'f1')).toHaveLength(1);
  });
  it('aucune carte nouvelle : rien ne change', async () => {
    await db.cards.bulkAdd([card('mistake', 1), card('threat', 1)]);
    const before = await db.cards.toArray();
    await addMistakeCards(1, []);
    expect(await db.cards.toArray()).toEqual(before);
  });
});
