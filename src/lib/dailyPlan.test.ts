// Plan du jour : plafond et priorités de la révision, étapes de la séance, piège du jour.
import { describe, expect, it } from 'vitest';
import { allowance, byRecentDue, DORMANT_AFTER_DAYS, dormancyChanges, FRESH_DUE, interleaveFresh, isDormant, isLongOverdue, nextStep, pickTrap, prioritize, RESERVED_NEW_DRILL, reviewedToday, sessionSteps, splitToday, takeToday, THREAT_STEP_MAX, type SessionInput } from './dailyPlan';
import { addDays } from './srs';
import { DUE_NEW, type CardKind } from '../db';

const card = (id: number, kind: string, due: string, motif?: string) => ({ id, kind, due, createdAt: id, motif, attempts: [] as { date: number; uci: string; ok: boolean }[] });

describe('révision plafonnée', () => {
  // P2-08 : à rang égal, les cartes devenues dues le plus récemment passent d'abord (avant : les plus anciennes).
  it('d’abord les motifs de l’objectif, puis Lis la menace, puis le reste ; à rang égal, les plus récemment dues', () => {
    const cs = [card(1, 'mistake', '2026-11-20', 'gain-rate'), card(2, 'threat', '2026-11-25'), card(3, 'mistake', '2026-11-26', 'piece-en-prise'),
      card(4, 'drill', '2026-11-10'), card(5, 'mistake', '2026-11-22', 'menace-ignoree')];
    const out = prioritize(cs as never[], (c: { motif?: string }) => c.motif as never, ['menace-ignoree', 'piece-en-prise']).map((c: { id: number }) => c.id);
    expect(out).toEqual([3, 5, 2, 1, 4]);
  });
  it('même échéance : la carte créée le plus récemment d’abord ; nouvelles positions en dernier, dans l’ordre reçu', () => {
    const cs = [card(1, 'drill', FRESH_DUE), card(2, 'mistake', '2026-11-20'), card(3, 'drill', FRESH_DUE), card(4, 'mistake', '2026-11-20'), card(5, 'drill', '2026-11-28')];
    expect(prioritize(cs as never[], () => undefined, []).map((c: { id: number }) => c.id)).toEqual([5, 4, 2, 1, 3]);
    expect([card(1, 'x', '2026-11-01'), card(2, 'x', '2026-11-03'), card(3, 'x', '2026-11-03')].sort(byRecentDue).map((c) => c.id)).toEqual([3, 2, 1]);
    expect(prioritize([], () => undefined, [])).toEqual([]);
    expect(FRESH_DUE).toBe(DUE_NEW);
  });
  it('plafond moins les cartes déjà revues aujourd’hui ; 0 = sans limite', () => {
    expect(allowance(15, 4)).toBe(11);
    expect(allowance(10, 12)).toBe(0);
    expect(allowance(0, 50)).toBe(Infinity);
    const now = Date.now();
    expect(reviewedToday([{ attempts: [{ date: now, uci: '', ok: true }] }, { attempts: [{ date: now - 3 * 86400000, uci: '', ok: false }] }, { attempts: [] }])).toBe(1);
  });
});

describe('séance du jour', () => {
  const base: SessionInput = { warmupDone: false, dueChapter: 3, trap: { id: 'englund', name: 'Gambit Englund' }, trapDone: false,
    threatLeft: 2, threatDoneToday: 0, reviseLeft: 15, reviseDoneToday: 0, gameToday: false };
  it('5 étapes avec durée ; « Continuer » = la première non faite', () => {
    const s = sessionSteps(base);
    expect(s.find((x) => x.id === 'game')).toMatchObject({ label: 'Une partie contre Maia', detail: 'sans aide' });
    expect(s.map((x) => x.id)).toEqual(['warmup', 'trap', 'threat', 'revise', 'game']);
    expect(s.map((x) => x.minutes)).toEqual([3, 4, 5, 10, 15]);
    expect(s[0].detail).toBe('chapitre 3 à revoir');
    expect(nextStep(s)!.id).toBe('warmup');
    expect(nextStep(sessionSteps({ ...base, warmupDone: true }))!.id).toBe('trap');
  });
  it('étapes sans objet cochées : plus de piège, rien à lire, rien à réviser ; tout fait → plus d’étape', () => {
    const s = sessionSteps({ ...base, warmupDone: true, trap: null, threatLeft: 0, reviseLeft: 0, reviseDoneToday: 7 });
    expect(s.filter((x) => x.done).map((x) => x.id)).toEqual(['warmup', 'trap', 'threat', 'revise']);
    expect(s[2].detail).toBe('rien aujourd’hui');
    expect(s[3].detail).toBe('faite');
    expect(nextStep(s)!.id).toBe('game');
    expect(nextStep(sessionSteps({ ...base, warmupDone: true, trapDone: true, threatLeft: 0, reviseLeft: 0, gameToday: true }))).toBeNull();
  });
  it('piège du jour : non maîtrisé, mes ouvertures d’abord', () => {
    const traps = [{ id: 'berger', chapter: 'mats' }, { id: 'petrov', chapter: 'dame' }, { id: 'englund', chapter: 'mes' }, { id: 'g6', chapter: 'mes' }];
    expect(pickTrap(traps, () => false)!.id).toBe('englund');
    expect(pickTrap(traps, (id) => id === 'englund' || id === 'g6')!.id).toBe('berger');
    expect(pickTrap(traps, () => true)).toBeNull();
  });
});

describe('séance du jour : « Lis la menace » (5 au plus) et Révision sans doublon', () => {
  const mk = (kind: 'threat' | 'mistake', i: number) => ({ kind, id: i });
  const all = [mk('mistake', 1), ...Array.from({ length: 7 }, (_, i) => mk('threat', 10 + i)), mk('mistake', 2), mk('mistake', 3)];
  it('au plus 5 positions « Lis la menace », retirées de la Révision', () => {
    const s = splitToday(all, Infinity, 0);
    expect(s.threat.map((c) => c.id)).toEqual([10, 11, 12, 13, 14]);
    expect(s.revise.map((c) => c.id)).toEqual([1, 15, 16, 2, 3]);
    expect(s.threat.length + s.revise.length).toBe(all.length);   // chaque carte comptée une fois
    expect(s.waiting).toBe(0);
  });
  it('plafond : les cartes au-delà attendent ; déjà 3 menaces revues aujourd’hui → 2 de plus', () => {
    const s = splitToday(all, 6, 3);
    expect(s.threat.map((c) => c.id)).toEqual([10, 11]);
    expect(s.revise.map((c) => c.id)).toEqual([1, 12, 13, 14]);
    expect(s.waiting).toBe(4);
    expect(splitToday(all, Infinity, 5).threat).toEqual([]);
    expect(THREAT_STEP_MAX).toBe(5);
  });
});

describe('places réservées aux nouvelles positions de répertoire (2 par jour)', () => {
  const due = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, kind: 'mistake' as const, due: '2026-11-20' }));
  const fresh = (n: number) => Array.from({ length: n }, (_, i) => ({ id: 100 + i, kind: 'drill' as const, due: FRESH_DUE }));
  const ids = (xs: { id: number }[]) => xs.map((c) => c.id);
  const isNew = (c: { due: string }) => c.due === FRESH_DUE;
  it('pile plus grande que le plafond : 2 places pour les nouvelles positions, le reste aux cartes échues', () => {
    expect(RESERVED_NEW_DRILL).toBe(2);
    const t = takeToday([...due(30), ...fresh(10)], 15, 2, isNew);
    expect(t).toHaveLength(15);
    expect(ids(t.filter(isNew))).toEqual([100, 101]);
    expect(ids(t.filter((c) => !isNew(c)))).toEqual(ids(due(13)));
  });
  it('moins de 2 nouvelles positions : seulement celles qui restent', () => {
    const t = takeToday([...due(30), ...fresh(1)], 15, 2, isNew);
    expect(ids(t.filter(isNew))).toEqual([100]);
    expect(t.filter((c) => !isNew(c))).toHaveLength(14);
    expect(takeToday(due(30), 15, 2, isNew)).toHaveLength(15);
  });
  it('plafond atteint (0 place) : rien ; 1 place : la nouvelle position passe d’abord', () => {
    expect(takeToday([...due(5), ...fresh(3)], 0, 2, isNew)).toEqual([]);
    expect(ids(takeToday([...due(5), ...fresh(3)], 1, 2, isNew))).toEqual([100]);
  });
  it('file vide ; peu de cartes échues : les places libres vont aussi aux nouvelles positions', () => {
    expect(takeToday([], 15, 2, isNew)).toEqual([]);
    expect(ids(takeToday([...due(3), ...fresh(10)], 15, 2, isNew))).toEqual([1, 2, 3, ...Array.from({ length: 10 }, (_, i) => 100 + i)]);
  });
  it('déjà 2 nouvelles positions présentées aujourd’hui (réserve 0) : ordre de priorité seul', () => {
    expect(takeToday([...due(30), ...fresh(10)], 15, 0, isNew).filter(isNew)).toEqual([]);
  });
  it('sans limite : toutes les cartes, comme avant', () => {
    const all = [...due(30), ...fresh(10)];
    expect(takeToday(all, Infinity, 2, isNew)).toBe(all);
    expect(splitToday(all, Infinity, 0, 2).waiting).toBe(0);
  });
  it('dans la séance : les nouvelles positions vont à la Révision, le reste attend', () => {
    const s = splitToday([...due(30), ...fresh(10)], 15, 0, 2);
    expect(s.revise.filter(isNew)).toHaveLength(2);
    expect(s.revise).toHaveLength(15);
    expect(s.waiting).toBe(25);
  });
});

describe('nouvelles positions : à tour de rôle entre les ouvertures', () => {
  const f = (openingId: string, order: number) => ({ id: `${openingId}${order}`, openingId, order });
  it('la moins avancée d’abord, une position de chacune, chacune dans son ordre d’apprentissage', () => {
    const fresh = [f('london', 2), f('london', 1), f('london', 3), f('g6', 5), f('g6', 4), f('english', 1)];
    expect(interleaveFresh(fresh, { london: 10, g6: 3, english: 3 }).map((c) => c.id)).toEqual(['english1', 'g64', 'london1', 'g65', 'london2', 'london3']);
    expect(interleaveFresh(fresh, {}).map((c) => c.id).slice(0, 3)).toEqual(['english1', 'g64', 'london1']);
    expect(interleaveFresh([], {})).toEqual([]);
  });
});

describe('mise de côté des cartes en retard de plus de 30 jours (P2-17)', () => {
  const T = '2026-11-30';
  const c = (id: number, late: number | 'new', extra: { kind?: CardKind; dormantAt?: number } = {}) =>
    ({ id, kind: 'mistake' as CardKind, due: late === 'new' ? FRESH_DUE : addDays(T, -late), createdAt: id, attempts: [], ...extra });
  const ids = (xs: { id: number }[]) => xs.map((x) => x.id);
  const isNew = (x: { due: string }) => x.due === FRESH_DUE;

  it('30 jours de retard exactement : non ; 31 jours : oui ; nouvelle position jamais présentée : jamais', () => {
    expect(DORMANT_AFTER_DAYS).toBe(30);
    expect(isLongOverdue(c(1, 30), T)).toBe(false);
    expect(isLongOverdue(c(2, 31), T)).toBe(true);
    expect(isLongOverdue(c(3, 400), T)).toBe(true);
    expect(isLongOverdue(c(4, 'new'), T)).toBe(false);
    expect(isLongOverdue(c(5, -3), T)).toBe(false);   // pas encore due
  });
  it('mises à jour : marquer les cartes à plus de 30 jours, réactiver celles qui ne le sont plus, ne rien toucher d’autre', () => {
    const cs = [c(1, 30), c(2, 31), c(3, 'new'), c(4, 45, { dormantAt: 5 }), c(5, -1, { dormantAt: 5 }), c(6, 2, { dormantAt: 5 })];
    const { mark, wake } = dormancyChanges(cs, T);
    expect(ids(mark)).toEqual([2]);
    expect(ids(wake)).toEqual([5, 6]);
    expect(isDormant(cs[3])).toBe(true);
    expect(isDormant(cs[0])).toBe(false);
  });
  it('ordre : cartes échues, puis mises de côté (même rang, puis les plus récemment mises de côté), puis nouvelles positions', () => {
    const cs = [c(1, 'new', { kind: 'drill' }), c(2, 40, { dormantAt: 100 }), c(3, 50, { kind: 'threat', dormantAt: 100 }), c(4, 5),
      c(5, 60, { dormantAt: 200 }), c(6, 35, { dormantAt: 100 }), c(7, 3, { kind: 'threat' })];
    expect(ids(prioritize(cs as never[], () => undefined, []))).toEqual([7, 4, 3, 5, 6, 2, 1]);
  });
  const due = (n: number) => Array.from({ length: n }, (_, i) => c(i + 1, i));
  const dormant = (n: number) => Array.from({ length: n }, (_, i) => c(50 + i, 40 + i, { dormantAt: 1000 - i }));
  const fresh = (n: number) => Array.from({ length: n }, (_, i) => c(100 + i, 'new', { kind: 'drill' }));
  it('file sous le plafond : les places libres vont aux cartes mises de côté, après les 2 places réservées et les cartes échues', () => {
    const t = takeToday([...due(5), ...dormant(20), ...fresh(10)], 15, 2, isNew, isDormant);
    expect(ids(t)).toEqual([1, 2, 3, 4, 5, ...ids(dormant(8)), 100, 101]);
    const s = splitToday([...due(5), ...dormant(20), ...fresh(10)], 15, 0, 2);
    expect([s.revise.length, s.waiting, s.dormant]).toEqual([15, 8, 12]);   // en attente : les 8 nouvelles positions restantes
  });
  it('file au plafond : aucune carte mise de côté ne revient, et elles ne comptent pas « en attente »', () => {
    const s = splitToday([...due(30), ...dormant(20), ...fresh(10)], 15, 0, 2);
    expect(s.revise.filter((x) => isDormant(x))).toEqual([]);
    expect([s.revise.length, s.waiting, s.dormant]).toEqual([15, 25, 20]);
  });
  it('les 2 places réservées restent prioritaires, même avec une seule place', () => {
    expect(ids(takeToday([...dormant(5), ...fresh(3)], 1, 2, isNew, isDormant))).toEqual([100]);
    expect(ids(takeToday([...dormant(5), ...fresh(3)], 3, 2, isNew, isDormant))).toEqual([50, 100, 101]);
  });
  it('sans limite : toutes les cartes, mises de côté comprises (après les échues), rien en attente ni de côté', () => {
    const all = prioritize([...fresh(2), ...dormant(3), ...due(4)] as never[], () => undefined, []) as ReturnType<typeof c>[];
    const s = splitToday(all, Infinity, 0, 2);
    expect(ids(s.revise)).toEqual([1, 2, 3, 4, 50, 51, 52, 100, 101]);
    expect([s.waiting, s.dormant]).toEqual([0, 0]);
  });
  it('« Lis la menace » prend aussi ses positions parmi les cartes mises de côté qui reviennent', () => {
    const thr = Array.from({ length: 3 }, (_, i) => c(200 + i, 40, { kind: 'threat', dormantAt: 1 }));
    const s = splitToday([...due(2), ...thr], 15, 0, 0);
    expect(ids(s.threat)).toEqual([200, 201, 202]);
    expect(ids(s.revise)).toEqual([1, 2]);
  });
});
