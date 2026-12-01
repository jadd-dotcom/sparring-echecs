// File de révision réelle (IndexedDB simulée) : plafond, 1 gaffe nouvelle et 1 position nouvelle garanties, 3 nouvelles au
// plus par jour (P2-19, D-020), ordre « plus récemment dues d'abord » (P2-08), mise de côté (P2-17), drill d'une
// ouverture, plafond « sans limite ».
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, DUE_NEW, type Card } from './db';
import { reviewCounts, reviewQueue, syncDormant } from './openings';
import { addDays, dayKey, schedule } from './lib/srs';

const today = dayKey();
let n = 0;
/** Tentative ancienne (1970) : la carte a déjà été tentée, sans compter dans les cartes revues aujourd'hui. */
const OLD_TRY = [{ date: 1, uci: 'a', ok: false }];
/** Révision : carte d'erreur déjà tentée, échue depuis `daysLate` jours. */
const mistake = (daysLate: number): Card => ({
  kind: 'mistake', gameId: 0, source: 'app', fen: `f${++n}`, myColor: 'w', playedUci: 'a', playedSan: 'a', bestUci: 'b', bestSan: 'b',
  wpBefore: 50, drop: 30, severity: 'blunder', step: 1, due: addDays(today, -daysLate), createdAt: n, attempts: OLD_TRY,
});
/** Gaffe nouvelle : carte d'erreur jamais tentée (créée après une partie, échue depuis `daysLate` jours). */
const fresh = (daysLate = 0, extra: Partial<Card> = {}): Card => ({ ...mistake(daysLate), step: 0, attempts: [], ...extra });
const drill = (openingId: string, order: number, due = DUE_NEW): Card => ({
  kind: 'drill', gameId: 0, source: 'app', fen: `d${++n}`, myColor: 'w', playedUci: '', playedSan: '', bestUci: 'e2e4', bestSan: 'e4',
  wpBefore: 0, drop: 0, severity: 'ok', step: 0, due, createdAt: n, attempts: [], openingId, key: `${openingId}-${order}`, order,
});
const isNew = (c: Card) => c.due === DUE_NEW;
const isFreshB = (c: Card) => c.kind === 'mistake' && c.attempts.length === 0;

beforeEach(async () => {
  await Promise.all([db.cards.clear(), db.meta.clear(), db.openings.clear(), db.games.clear()]);
  await db.meta.put({ key: 'reviseCap', value: 15 });
});

describe('file de révision (P2-19, D-020)', () => {
  it('30 révisions, 20 gaffes nouvelles, 3 positions nouvelles : 13 révisions (les plus récemment dues), 1 gaffe, 1 position', async () => {
    await db.cards.bulkAdd([...Array.from({ length: 30 }, (_, i) => mistake(i)), ...Array.from({ length: 20 }, () => fresh(1)),
      drill('london', 1), drill('london', 2), drill('g6', 1)]);
    const q = await reviewQueue();
    expect(q).toHaveLength(15);
    expect(q.filter((c) => !isNew(c) && !isFreshB(c)).map((c) => c.due)).toEqual(Array.from({ length: 13 }, (_, i) => addDays(today, -i)));
    expect([q.filter(isFreshB).length, q.filter(isNew).length]).toEqual([1, 1]);
    expect(await reviewCounts()).toMatchObject({ today: 15, waiting: 17, reserve: 19 + 2, dormant: 0 });
  });
  it('aucune révision : 3 nouvelles seulement, 2 gaffes et 1 position ; le reste en réserve', async () => {
    await db.cards.bulkAdd([...Array.from({ length: 20 }, () => fresh(1)), drill('london', 1), drill('london', 2)]);
    const q = await reviewQueue();
    expect([q.length, q.filter(isFreshB).length, q.filter(isNew).length]).toEqual([3, 2, 1]);
    expect(await reviewCounts()).toMatchObject({ today: 3, waiting: 0, reserve: 19 });
  });
  it('aucune gaffe nouvelle, aucune position nouvelle : toutes les places aux révisions', async () => {
    await db.cards.bulkAdd(Array.from({ length: 30 }, (_, i) => mistake(i)));
    expect(await reviewQueue()).toHaveLength(15);
    expect(await reviewCounts()).toMatchObject({ waiting: 15, reserve: 0 });
  });
  it('gaffes nouvelles : gaffes avant erreurs, motif de sécurité d’abord (analyse de la partie), puis partie la plus récente', async () => {
    const mk = (gameId: number, severity: Card['severity'], playedUci: string) => fresh(1, { gameId, severity, playedUci });
    await db.games.bulkPut([
      { id: 1, source: 'chesscom', date: 1000, myColor: 'w', startFen: 'startpos', uci: [], san: [], result: '1-0', score: 1, termination: '',
        analysis: [{ ply: 3, uci: 'p1', san: '', bestUci: 'b', wpBefore: 50, drop: 30, severity: 'blunder', detail: { motif: 'piece-en-prise' } } as never] },
      { id: 2, source: 'chesscom', date: 3000, myColor: 'w', startFen: 'startpos', uci: [], san: [], result: '1-0', score: 1, termination: '' },
      { id: 3, source: 'chesscom', date: 5000, myColor: 'w', startFen: 'startpos', uci: [], san: [], result: '1-0', score: 1, termination: '' },
    ]);
    const ids = await db.cards.bulkAdd([mk(3, 'mistake', 'e1'), mk(2, 'blunder', 'r2'), mk(1, 'blunder', 'p1'), mk(3, 'blunder', 'r3')], { allKeys: true });
    const q = await reviewQueue();
    expect(q.map((c) => c.id)).toEqual([ids[2], ids[3]]);   // pièce en prise (partie ancienne), puis la partie la plus récente
  });
  it('3 nouvelles déjà présentées aujourd’hui (2 gaffes, 1 position) : plus aucune nouvelle', async () => {
    const now = [{ date: Date.now(), uci: 'a', ok: false }];
    await db.meta.put({ key: 'drillIntroduced', value: { day: today, count: 1 } });
    await db.cards.bulkAdd([fresh(-1, { attempts: now }), fresh(-1, { attempts: now }), ...Array.from({ length: 5 }, (_, i) => mistake(i)),
      ...Array.from({ length: 5 }, () => fresh(1)), drill('london', 1)]);
    const q = await reviewQueue();
    expect(q).toHaveLength(5);
    expect(q.some((c) => isFreshB(c) || isNew(c))).toBe(false);
  });
  it('gaffe nouvelle tentée puis ratée : elle devient une révision (sa première tentative date d’hier)', async () => {
    const id = await db.cards.add(fresh(1));
    let q = await reviewQueue();
    expect(q.map((c) => c.id)).toEqual([id]);
    const card = (await db.cards.get(id))!;
    await db.cards.update(id, { ...schedule(card, false, addDays(today, -1)), attempts: [{ date: Date.now() - 86_400_000, uci: 'x', ok: false }] });
    expect((await db.cards.get(id))!.due).toBe(today);
    await db.cards.bulkAdd(Array.from({ length: 30 }, (_, i) => mistake(i + 1)));
    q = await reviewQueue();
    expect(q[0].id).toBe(id);   // révision la plus récemment due
    expect(await reviewCounts()).toMatchObject({ reserve: 0 });
  });
  it('gaffe jamais tentée vieille de 40 jours : jamais mise de côté, elle reste une nouvelle', async () => {
    const id = await db.cards.add(fresh(40));
    expect(await syncDormant()).toEqual({ marked: 0, woken: 0 });
    expect((await reviewQueue()).map((c) => c.id)).toEqual([id]);
    expect((await db.cards.get(id))!.dormantAt).toBeUndefined();
  });
  it('plafond atteint (15 cartes déjà revues aujourd’hui) : rien de plus, pas même les garanties ; file vide : rien', async () => {
    expect(await reviewQueue()).toEqual([]);
    const done = Array.from({ length: 15 }, () => ({ ...mistake(-3), attempts: [{ date: Date.now(), uci: 'b', ok: true }] }));
    await db.cards.bulkAdd([...done, ...Array.from({ length: 5 }, (_, i) => mistake(i)), fresh(1), drill('london', 1)]);
    expect(await reviewQueue()).toEqual([]);
  });
  it('sans limite : comme avant, toutes les cartes échues (gaffes jamais tentées comprises), puis les nouvelles positions du jour', async () => {
    await db.meta.put({ key: 'reviseCap', value: 0 });
    await db.cards.bulkAdd([...Array.from({ length: 30 }, (_, i) => mistake(i)), ...Array.from({ length: 4 }, () => fresh(1)), fresh(-1), drill('london', 1), drill('london', 2)]);
    const q = await reviewQueue();
    expect(q).toHaveLength(36);
    expect(q.slice(-2).every(isNew)).toBe(true);
    expect(await reviewCounts()).toMatchObject({ waiting: 0, dormant: 0, reserve: 1 });   // la gaffe créée aujourd'hui (due demain)
  });
  it('drill d’une ouverture : sans plafond, les plus récemment dues d’abord, puis les nouvelles dans l’ordre d’apprentissage', async () => {
    await db.cards.bulkAdd([drill('london', 3, addDays(today, -9)), drill('london', 4, addDays(today, -1)), drill('london', 2), drill('london', 1),
      drill('g6', 1, addDays(today, -2))]);
    const q = await reviewQueue('london');
    expect(q.map((c) => c.key)).toEqual(['london-4', 'london-3', 'london-1', 'london-2']);
  });
});

describe('mise de côté des cartes déjà tentées en retard de plus de 30 jours (P2-17)', () => {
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
    expect(q.filter(isNew)).toHaveLength(1);   // 1 position nouvelle par jour (D-020)
    expect(q.slice(0, 5).map((x) => x.due)).toEqual(Array.from({ length: 5 }, (_, i) => addDays(today, -i)));
    expect(q.slice(5, 14).map((x) => x.due)).toEqual([59, 40, 41, 42, 43, 44, 45, 46, 47].map((d) => addDays(today, -d)));
    expect(await reviewCounts()).toMatchObject({ today: 15, waiting: 0, dormant: 11, reserve: 1 });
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

// Base proche de l'export du propriétaire du 01/12/2026 (chiffres du directeur de projet) : 838 cartes, 376 positions de
// répertoire actives (296 nouvelles, 80 avec une échéance dont 59 sans tentative), 194 cartes de gaffe dont 166 jamais
// tentées, retard maximal 6 jours, aucune carte mise de côté. Le premier calcul de la file n'écrit rien.
describe('premier calcul de la file sur une base comme celle du propriétaire (P2-19)', () => {
  it('838 cartes : nombre et champs identiques avant et après ; 1 gaffe et 1 position nouvelles, 13 révisions', async () => {
    const late = (i: number) => i % 7;   // 0 à 6 jours de retard
    const cards: Card[] = [
      ...Array.from({ length: 296 }, (_, i) => drill(i % 2 ? 'london' : 'g6', i)),
      ...Array.from({ length: 59 }, (_, i) => drill('london', 1000 + i, addDays(today, i < 40 ? -late(i) : 1 + (i % 9)))),   // apprises en leçon
      ...Array.from({ length: 21 }, (_, i) => ({ ...drill('g6', 2000 + i, addDays(today, i < 10 ? -late(i) : 2 + i)), attempts: OLD_TRY })),
      ...Array.from({ length: 166 }, (_, i) => fresh(late(i), { severity: i < 100 ? 'blunder' : 'mistake' })),
      ...Array.from({ length: 28 }, (_, i) => ({ ...mistake(late(i)), due: addDays(today, i < 20 ? -late(i) : 3) })),
      ...Array.from({ length: 268 }, (_, i) => ({ ...drill('archived', 3000 + i, addDays(today, 5 + (i % 20))), attempts: OLD_TRY })),
    ];
    expect(cards).toHaveLength(838);
    await db.openings.put({ id: 'archived', name: 'Archivée', color: 'w', forced: [], pgn: '*', builtin: false, checks: {}, updatedAt: 1, archived: true } as never);
    await db.cards.bulkAdd(cards);
    const before = await db.cards.toArray();
    const q = await reviewQueue();
    const counts = await reviewCounts();
    expect(await db.cards.toArray()).toEqual(before);
    expect([q.filter(isFreshB).length, q.filter(isNew).length, q.length]).toEqual([1, 1, 15]);
    expect(counts).toMatchObject({ today: 15, dormant: 0, reserve: 166 + 296 - 2 });
    expect(counts.waiting).toBe(40 + 10 + 20 - 13);   // révisions échues restantes
  });
});
