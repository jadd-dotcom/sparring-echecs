// Migration Dexie réelle : une base créée au schéma v1 (première version de l'appli) s'ouvre en v3 sans perte.
import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';

describe('migration du schéma Dexie 1 → 3', () => {
  it('cartes sans type → « mistake », parties et meta conservées, nouvelles tables créées', async () => {
    const old = new Dexie('sparring-echecs');
    old.version(1).stores({ games: '++id, date, source, externalId', cards: '++id, due, gameId, source', meta: 'key' });
    await old.table('games').add({ source: 'app', date: 1, uci: ['e2e4'] });
    await old.table('cards').bulkAdd([{ due: '2026-11-20', gameId: 1, source: 'app', attempts: [] }, { due: '2026-11-21', gameId: 1, source: 'app', attempts: [] }]);
    await old.table('meta').put({ key: 'profile', value: { rating: 950, gamesPlayed: 4, nextColor: 'w' } });
    old.close();

    const { db } = await import('./db'); // ouverture par l'appli : upgrades v2 et v3
    await db.open();
    expect(db.verno).toBe(3);
    expect((await db.cards.toArray()).map((c) => c.kind)).toEqual(['mistake', 'mistake']);
    expect(await db.cards.where('kind').equals('mistake').count()).toBe(2);
    expect(await db.games.count()).toBe(1);
    expect((await db.meta.get('profile'))?.value).toEqual({ rating: 950, gamesPlayed: 4, nextColor: 'w' });
    expect(await db.openings.count()).toBe(0);
    expect(await db.holes.count()).toBe(0);
    expect(await db.mateRuns.count()).toBe(0);
    db.close();
  });
});

// P2-17 : mise de côté. Pas de nouvelle version du schéma : `dormantAt` est un champ facultatif, non indexé. On part d'une
// base au schéma actuel (v3) remplie de cartes, déclarée comme dans `main` avant P2-17, puis on la relit avec cette
// déclaration (retour arrière).
describe('mise de côté (P2-17) sur une base au schéma actuel', () => {
  const declareV3 = (d: Dexie) => {
    d.version(1).stores({ games: '++id, date, source, externalId', cards: '++id, due, gameId, source', meta: 'key' });
    d.version(2).stores({
      games: '++id, date, source, externalId, openingId', cards: '++id, due, gameId, source, kind, openingId, [openingId+key]',
      meta: 'key', openings: 'id', holes: '++id, openingId, [openingId+key]',
    });
    d.version(3).stores({ mateRuns: '++id, level, date' });
    return d;
  };

  it('827 cartes : même nombre, aucun champ existant modifié, et la base se relit avec la déclaration d’avant', async () => {
    const { db } = await import('./db');
    const { syncDormant } = await import('./openings');
    const { addDays, dayKey } = await import('./lib/srs');
    db.close();
    await Dexie.delete('sparring-echecs');
    const today = dayKey();
    const cards = Array.from({ length: 827 }, (_, i) => {
      // 410 nouvelles positions, 250 cartes échues (0 à 89 jours de retard), 167 à venir
      const due = i < 410 ? 'new' : i < 660 ? addDays(today, -((i - 410) % 90)) : addDays(today, 1 + (i % 30));
      return { kind: i < 410 ? 'drill' : 'mistake', gameId: i, source: 'app', fen: `f${i}`, myColor: 'w', playedUci: 'a', playedSan: 'a',
        bestUci: 'b', bestSan: 'b', wpBefore: 50, drop: 30, severity: 'blunder', step: i % 5, due, createdAt: 1_790_000_000_000 + i,
        attempts: i % 3 ? [{ date: 1_790_000_000_000 + i, uci: 'a', ok: i % 2 === 0, hints: 1 }] : [] };
    });
    const old = declareV3(new Dexie('sparring-echecs'));
    await old.table('cards').bulkAdd(cards);
    const before = await old.table('cards').toArray();
    old.close();

    await db.open();
    expect(db.verno).toBe(3);
    // P2-19 : seules les cartes déjà tentées sont mises de côté.
    const late = before.filter((c) => c.due !== 'new' && c.attempts.length > 0 && c.due < addDays(today, -30)).length;
    expect(late).toBeGreaterThan(80);   // retards de 31 à 89 jours, cartes tentées
    const r = await syncDormant(today, 1_796_000_000_000);
    expect(r).toEqual({ marked: late, woken: 0 });
    const after = await db.cards.toArray();
    expect(after).toHaveLength(827);
    expect(after.map((c) => { const rest = { ...c }; delete rest.dormantAt; return rest; })).toEqual(before);
    expect(after.filter((c) => c.dormantAt === 1_796_000_000_000)).toHaveLength(late);
    expect(after.filter((c) => c.due === 'new').every((c) => c.dormantAt === undefined)).toBe(true);
    db.close();

    // Retour arrière : la déclaration d'avant P2-17 ouvre la base (même version 3), lit les 827 cartes ; les cartes mises
    // de côté y sont de simples cartes échues (`due` inchangé, index `due` intact).
    const back = declareV3(new Dexie('sparring-echecs'));
    await back.open();
    expect(back.verno).toBe(3);
    expect(await back.table('cards').count()).toBe(827);
    expect(await back.table('cards').where('due').belowOrEqual(today).count()).toBe(250);
    back.close();
  });
});
