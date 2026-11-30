// File de révision réelle (IndexedDB simulée) : plafond, ordre « plus récemment dues d'abord », 2 places pour de nouvelles
// positions de répertoire, drill d'une ouverture, plafond « sans limite » (P2-08).
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, DUE_NEW, type Card } from './db';
import { reviewCounts, reviewQueue, syncDormant } from './openings';
import { addDays, dayKey, schedule } from './lib/srs';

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

describe('mise de côté des cartes en retard de plus de 30 jours (P2-17)', () => {
  const strip = (c: Card) => { const rest = { ...c }; delete rest.dormantAt; return rest; };
  it('30 jours de retard : reste dans la file ; 31 jours : mise de côté, sans rien changer d’autre ; nouvelle position : jamais', async () => {
    const [a, b, c] = await db.cards.bulkAdd([mistake(30), mistake(31), drill('london', 1)], { allKeys: true });
    await db.cards.update(c, { createdAt: 1 });   // nouvelle position créée il y a longtemps : toujours pas concernée
    const before = await db.cards.toArray();
    expect(await syncDormant(today, 777)).toEqual({ marked: 1, woken: 0 });
    const after = await db.cards.toArray();
    expect(after.map((x) => x.dormantAt)).toEqual([undefined, 777, undefined]);
    expect(after.map(strip)).toEqual(before);           // échéance, intervalle, historique : tels quels
    expect(await syncDormant(today, 999)).toEqual({ marked: 0, woken: 0 });   // sans effet au second passage
    expect((await db.cards.get(b))!.dormantAt).toBe(777);
    expect((await db.cards.get(a))!.dormantAt).toBeUndefined();
  });
  it('file sous le plafond : les cartes mises de côté complètent la file, les plus récemment mises de côté d’abord', async () => {
    await db.cards.bulkAdd([...Array.from({ length: 5 }, (_, i) => mistake(i)), ...Array.from({ length: 20 }, (_, i) => mistake(40 + i)), drill('london', 1), drill('london', 2)]);
    await syncDormant(today, 1);
    await db.cards.filter((x) => x.due === addDays(today, -59)).modify({ dormantAt: 2 });   // mise de côté plus récemment
    const q = await reviewQueue();
    expect(q).toHaveLength(15);
    expect(q.filter(isNew)).toHaveLength(2);
    expect(q.slice(0, 5).map((x) => x.due)).toEqual(Array.from({ length: 5 }, (_, i) => addDays(today, -i)));
    expect(q.slice(5, 13).map((x) => x.due)).toEqual([59, 40, 41, 42, 43, 44, 45, 46].map((d) => addDays(today, -d)));
    expect(await reviewCounts()).toMatchObject({ today: 15, waiting: 0, dormant: 12 });
  });
  it('file au plafond : aucune carte mise de côté ne revient ; elles sortent du compteur « en attente »', async () => {
    await db.cards.bulkAdd([...Array.from({ length: 30 }, (_, i) => mistake(i)), ...Array.from({ length: 50 }, (_, i) => mistake(31 + i))]);
    const q = await reviewQueue();
    expect(q).toHaveLength(15);
    expect(q.every((x) => x.dormantAt === undefined)).toBe(true);
    expect(await reviewCounts()).toMatchObject({ today: 15, waiting: 15, dormant: 50 });
  });
  it('carte revenue puis réussie : cycle normal, marque effacée ; revenue puis ratée : demain, marque effacée', async () => {
    const [ok, ko] = await db.cards.bulkAdd([{ ...mistake(40), step: 3 }, { ...mistake(50), step: 2 }], { allKeys: true });
    const q = await reviewQueue();
    expect(q.map((x) => x.id)).toEqual([ok, ko]);
    expect(q.every((x) => typeof x.dormantAt === 'number')).toBe(true);
    for (const [id, success] of [[ok, true], [ko, false]] as const) {
      const card = (await db.cards.get(id))!;
      await db.cards.update(id, { ...schedule(card, success, today), attempts: [...card.attempts, { date: Date.now(), uci: 'b', ok: success }] });
    }
    const [a, b] = await db.cards.bulkGet([ok, ko]);
    expect(a).toMatchObject({ step: 4, due: addDays(today, 30) });
    expect(b).toMatchObject({ step: 0, due: addDays(today, 1) });
    expect([a!.dormantAt, b!.dormantAt]).toEqual([undefined, undefined]);
    expect(JSON.stringify([a, b])).not.toContain('dormantAt');   // absent de l'export JSON
    expect(await reviewCounts()).toMatchObject({ waiting: 0, dormant: 0 });
  });
  it('« Passer » (échéance à demain) efface aussi la marque ; une écriture sans échéance la garde', async () => {
    const id = await db.cards.add(mistake(40));
    await syncDormant(today, 5);
    await db.cards.update(id, { attempts: [{ date: 1, uci: 'x', ok: false, q: 1 }] });
    expect((await db.cards.get(id))!.dormantAt).toBe(5);
    await db.cards.update(id, { due: addDays(today, 1) });
    expect((await db.cards.get(id))!.dormantAt).toBeUndefined();
  });
  it('marque restée sur une carte révisée par une version précédente de l’appli : effacée au passage suivant', async () => {
    const id = await db.cards.add({ ...mistake(-3), dormantAt: 5 });
    expect(await syncDormant(today, 9)).toEqual({ marked: 0, woken: 1 });
    expect((await db.cards.get(id))!.dormantAt).toBeUndefined();
  });
  it('sans limite : toutes les cartes, mises de côté comprises, après les cartes échues', async () => {
    await db.meta.put({ key: 'reviseCap', value: 0 });
    await db.cards.bulkAdd([mistake(45), mistake(2), mistake(35), drill('london', 1)]);
    const q = await reviewQueue();
    expect(q.map((x) => x.due)).toEqual([addDays(today, -2), addDays(today, -35), addDays(today, -45), DUE_NEW]);
    expect(await reviewCounts()).toMatchObject({ today: 4, waiting: 0, dormant: 0 });
  });
});
