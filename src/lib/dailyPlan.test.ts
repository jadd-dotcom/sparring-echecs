// Plan du jour : plafond et priorités de la révision, étapes de la séance, piège du jour.
import { describe, expect, it } from 'vitest';
import {
  allowance, blundersShownToday, byRecentDue, DAILY_NEW, dailyQueue, DORMANT_AFTER_DAYS, dormancyChanges, FRESH_DUE, GUARANTEED_NEW, interleaveFresh,
  isDormant, isFreshBlunder, isLongOverdue, isNewCard, nextStep, orderFreshBlunders, pickTrap, prioritize, reviewedToday, sessionSteps, splitThreat,
  THREAT_STEP_MAX, type SessionInput,
} from './dailyPlan';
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
    const s = splitThreat(all, 0);
    expect(s.threat.map((c) => c.id)).toEqual([10, 11, 12, 13, 14]);
    expect(s.revise.map((c) => c.id)).toEqual([1, 15, 16, 2, 3]);
    expect(s.threat.length + s.revise.length).toBe(all.length);   // chaque carte comptée une fois
  });
  it('déjà 3 menaces revues aujourd’hui → 2 de plus ; 5 → aucune', () => {
    expect(splitThreat(all, 3).threat.map((c) => c.id)).toEqual([10, 11]);
    expect(splitThreat(all, 5).threat).toEqual([]);
    expect(THREAT_STEP_MAX).toBe(5);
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

const tried = [{ date: 1, uci: 'a', ok: false }];

describe('mise de côté des cartes en retard de plus de 30 jours (P2-17, P2-19)', () => {
  const T = '2026-11-30';
  const c = (id: number, late: number | 'new', extra: { kind?: CardKind; dormantAt?: number; attempts?: typeof tried } = {}) =>
    ({ id, kind: 'mistake' as CardKind, due: late === 'new' ? FRESH_DUE : addDays(T, -late), createdAt: id, attempts: tried, ...extra });
  const ids = (xs: { id: number }[]) => xs.map((x) => x.id);

  it('carte déjà tentée : 30 jours de retard exactement, non ; 31 jours, oui', () => {
    expect(DORMANT_AFTER_DAYS).toBe(30);
    expect(isLongOverdue(c(1, 30), T)).toBe(false);
    expect(isLongOverdue(c(2, 31), T)).toBe(true);
    expect(isLongOverdue(c(5, -3), T)).toBe(false);   // pas encore due
  });
  it('carte jamais tentée : jamais mise de côté (gaffe de 40 jours, position apprise en leçon, nouvelle position)', () => {
    expect(isLongOverdue(c(1, 40, { attempts: [] }), T)).toBe(false);
    expect(isLongOverdue(c(2, 400, { kind: 'drill', attempts: [] }), T)).toBe(false);
    expect(isLongOverdue(c(3, 'new', { kind: 'drill', attempts: [] }), T)).toBe(false);
  });
  it('mises à jour : marquer les cartes tentées à plus de 30 jours ; réactiver celles qui ne le sont plus ou jamais tentées', () => {
    const cs = [c(1, 30), c(2, 31), c(3, 'new', { kind: 'drill', attempts: [] }), c(4, 45, { dormantAt: 5 }), c(5, -1, { dormantAt: 5 }),
      c(6, 40, { attempts: [] }), c(7, 50, { attempts: [], dormantAt: 5 })];
    const { mark, wake } = dormancyChanges(cs, T);
    expect(ids(mark)).toEqual([2]);
    expect(ids(wake)).toEqual([5, 7]);
    expect(isDormant(cs[3])).toBe(true);
  });
  it('ordre : cartes échues, puis mises de côté (même rang, puis les plus récemment mises de côté), puis nouvelles positions', () => {
    const cs = [c(1, 'new', { kind: 'drill' }), c(2, 40, { dormantAt: 100 }), c(3, 50, { kind: 'threat', dormantAt: 100 }), c(4, 5),
      c(5, 60, { dormantAt: 200 }), c(6, 35, { dormantAt: 100 }), c(7, 3, { kind: 'threat' })];
    expect(ids(prioritize(cs as never[], () => undefined, []))).toEqual([7, 4, 3, 5, 6, 2, 1]);
  });
});

describe('nouvelles cartes : 1 gaffe et 1 position garanties, 3 nouvelles au plus par jour (P2-19, D-020)', () => {
  const rev = (n: number) => Array.from({ length: n }, (_, i) => `r${i + 1}`);
  const dor = (n: number) => Array.from({ length: n }, (_, i) => `z${i + 1}`);
  const bl = (n: number) => Array.from({ length: n }, (_, i) => `g${i + 1}`);
  const dr = (n: number) => Array.from({ length: n }, (_, i) => `p${i + 1}`);
  const none = { blunder: 0, drill: 0 };
  const q = (reviews: string[], blunders: string[], drills: string[], left = 15, shown = none, dormant: string[] = []) =>
    dailyQueue({ reviews, dormant, blunders, drills, left, shown });

  it('quotas : 2 gaffes et 1 position par jour, dont 1 et 1 garanties', () => {
    expect(DAILY_NEW).toEqual({ blunder: 2, drill: 1 });
    expect(GUARANTEED_NEW).toEqual({ blunder: 1, drill: 1 });
  });
  it('aucune révision en attente : 3 nouvelles seulement (2 gaffes, 1 position), le reste en réserve', () => {
    const r = q([], bl(40), dr(20));
    expect(r.today).toEqual(['g1', 'g2', 'p1']);
    expect([r.reviewsLeft, r.newTaken]).toEqual([0, 3]);
  });
  it('révisions au-dessus du plafond : les 2 garanties passent quand même, 13 révisions', () => {
    const r = q(rev(40), bl(5), dr(5));
    expect(r.today).toEqual([...rev(13), 'g1', 'p1']);
    expect(r.reviewsLeft).toBe(27);
  });
  it('plus de gaffes nouvelles que de places : 2 au plus, les premières dans l’ordre reçu', () => {
    const r = q(rev(10), bl(50), dr(3));
    expect(r.today).toEqual([...rev(10), 'g1', 'g2', 'p1']);
    expect(r.today).toHaveLength(13);
  });
  it('aucune gaffe nouvelle : sa place revient aux révisions, pas aux positions', () => {
    expect(q(rev(40), [], dr(5)).today).toEqual([...rev(14), 'p1']);
    expect(q(rev(3), [], dr(5)).today).toEqual([...rev(3), 'p1']);
  });
  it('aucune position nouvelle : sa place revient aux révisions, pas aux gaffes', () => {
    expect(q(rev(40), bl(5), []).today).toEqual([...rev(14), 'g1']);
    expect(q(rev(3), bl(5), []).today).toEqual([...rev(3), 'g1', 'g2']);
  });
  it('3 nouvelles déjà présentées aujourd’hui : plus aucune ; 1 gaffe déjà vue : plus de garantie, mais une 2e s’il reste de la place', () => {
    expect(q(rev(5), bl(5), dr(5), 15, { blunder: 2, drill: 1 }).today).toEqual(rev(5));
    expect(q(rev(40), bl(5), dr(5), 14, { blunder: 1, drill: 0 }).today).toEqual([...rev(13), 'p1']);
    expect(q(rev(3), bl(5), dr(5), 14, { blunder: 1, drill: 0 }).today).toEqual([...rev(3), 'g1', 'p1']);
  });
  it('places restantes : 0 → rien ; 1 → la gaffe garantie ; 2 → la gaffe et la position', () => {
    expect(q(rev(5), bl(5), dr(5), 0).today).toEqual([]);
    expect(q(rev(5), bl(5), dr(5), 1).today).toEqual(['g1']);
    expect(q(rev(5), bl(5), dr(5), 2).today).toEqual(['g1', 'p1']);
  });
  it('cartes mises de côté : seulement s’il reste de la place après les révisions et les nouvelles', () => {
    const r = q(rev(5), bl(5), dr(5), 15, none, dor(20));
    expect(r.today).toEqual([...rev(5), ...dor(7), 'g1', 'g2', 'p1']);
    expect(r.dormantLeft).toBe(13);
    expect(q(rev(40), bl(5), dr(5), 15, none, dor(20)).dormantLeft).toBe(20);
  });
  it('gaffe nouvelle = carte d’erreur sans tentative ; tentée puis ratée : une révision', () => {
    const fresh = { kind: 'mistake' as CardKind, attempts: [], due: '2026-11-29' };
    expect([isFreshBlunder(fresh), isNewCard(fresh)]).toEqual([true, true]);
    expect(isFreshBlunder({ ...fresh, attempts: tried })).toBe(false);
    expect(isFreshBlunder({ ...fresh, kind: undefined })).toBe(true);           // anciennes cartes sans type
    expect(isFreshBlunder({ ...fresh, kind: 'threat' })).toBe(false);           // « Lis la menace » : inchangé
    expect(isNewCard({ kind: 'drill', attempts: [], due: '2026-11-29' })).toBe(false);   // position apprise en leçon
  });
  it('gaffes nouvelles déjà présentées : première tentative datée d’aujourd’hui', () => {
    const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10).getTime();
    const cs = [
      { kind: 'mistake' as CardKind, attempts: [{ date: at(2026, 12, 1), uci: 'a', ok: false }, { date: at(2026, 12, 1), uci: 'b', ok: true }] },
      { kind: 'mistake' as CardKind, attempts: [{ date: at(2026, 11, 20), uci: 'a', ok: false }, { date: at(2026, 12, 1), uci: 'b', ok: true }] },
      { kind: 'threat' as CardKind, attempts: [{ date: at(2026, 12, 1), uci: 'a', ok: true }] },
      { kind: 'mistake' as CardKind, attempts: [] },
    ];
    expect(blundersShownToday(cs, '2026-12-01')).toBe(1);
  });
  it('ordre des gaffes nouvelles : gaffes avant erreurs, motifs prioritaires, partie récente, perte forte', () => {
    type B = { id: string; severity: 'blunder' | 'mistake'; drop: number; createdAt: number; motif?: string; date: number };
    const b = (id: string, severity: B['severity'], motif: string | undefined, date: number, drop: number): B => ({ id, severity, drop, createdAt: 0, motif, date });
    const cs = [b('err', 'mistake', 'piece-en-prise', 9, 90), b('autre-recent', 'blunder', 'gain-rate', 9, 30), b('prise-ancienne', 'blunder', 'piece-en-prise', 1, 20),
      b('sans-motif', 'blunder', undefined, 5, 40), b('menace-recente', 'blunder', 'menace-ignoree', 8, 25), b('menace-recente-forte', 'blunder', 'menace-ignoree', 8, 60)];
    const out = orderFreshBlunders(cs, (c) => ({ motif: c.motif as never, gameDate: c.date }), ['piece-en-prise', 'menace-ignoree']).map((c) => c.id);
    expect(out).toEqual(['menace-recente-forte', 'menace-recente', 'prise-ancienne', 'autre-recent', 'sans-motif', 'err']);
  });
});
