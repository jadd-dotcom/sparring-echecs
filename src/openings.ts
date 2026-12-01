// Service « ouvertures » : stockage du répertoire, cartes de drill, trous, vérification Stockfish.
import { Chess } from 'chess.js';
import { db, DUE_NEW, type Card, type Game, type Hole, type MoveCheck, type Opening } from './db';
import { BUILTIN_OPENINGS } from './data/openings';
import builtinChecks from './data/repertoire-checks.json';
import {
  addLine, buildIndex, drillPositions, fenKey, findBookExit, lines, myMoves, parsePgn, toPgn, type BookExit, type RepNode,
} from './lib/repertoire';
import { stockfish } from './engines/stockfish';
import { evalToCp, type Eval } from './lib/winpct';
import { addDays, dayKey, INTERVALS } from './lib/srs';
import {
  allowance, blundersShownToday, byRecentDue, dailyQueue, DEFAULT_REVISE_CAP, dormancyChanges, interleaveFresh, isDormant, isFreshBlunder,
  orderFreshBlunders, prioritize, reviewedToday, splitThreat,
} from './lib/dailyPlan';
import { SAFETY_MOTIFS } from './lib/mistakeCards';
import type { Motif } from './lib/report/motifs';
import { GOALS, type GoalState } from './lib/goals';

export const MAX_LOSS_CP = 50;         // 0,5 pion
export const NEW_DRILL_PER_DAY = 10;   // nouvelles positions de répertoire introduites par jour

export const checkKey = (fen: string, uci: string) => fenKey(fen) + ' ' + uci;

export function treeOf(o: Opening): RepNode {
  return parsePgn(o.pgn).root;
}

/**
 * Crée les ouvertures pré-chargées au premier lancement (et après une mise à jour de l'appli),
 * et range une seule fois dans les Archives celles qui y sont passées (on peut ensuite les en ressortir).
 */
export async function ensureOpenings() {
  const seeded = (await db.meta.get('openingsSeeded'))?.value as string[] | undefined;
  const archivedOnce = new Set(((await db.meta.get('openingsArchived'))?.value as string[] | undefined) ?? []);
  const done = new Set(seeded ?? []);
  let changed = false;
  let archChanged = false;
  for (const def of BUILTIN_OPENINGS) {
    const { archived, ...rest } = def;
    if (!done.has(def.id)) {
      if (!(await db.openings.get(def.id))) {
        const checks = (builtinChecks as Record<string, Record<string, MoveCheck>>)[def.id] ?? {};
        await db.openings.put({ ...rest, builtin: true, checks, updatedAt: Date.now(), ...(archived ? { archived: true } : {}) });
        await syncDrillCards(def.id);
      }
      done.add(def.id);
      changed = true;
    }
    if (archived && !archivedOnce.has(def.id)) {
      await db.openings.update(def.id, { archived: true });
      archivedOnce.add(def.id);
      archChanged = true;
    }
  }
  if (changed) await db.meta.put({ key: 'openingsSeeded', value: [...done] });
  if (archChanged) await db.meta.put({ key: 'openingsArchived', value: [...archivedOnce] });
  await applyBuiltinUpdates();
}

/**
 * Lignes ajoutées après coup à une ouverture pré-chargée (`updates`) : fusionnées une seule fois dans le répertoire
 * déjà enregistré, sans toucher aux lignes que j'ai ajoutées ou retirées moi-même ; leurs vérifications Stockfish
 * sont reprises et les nouvelles positions entrent dans le drill.
 */
export async function applyBuiltinUpdates() {
  const revs = { ...(((await db.meta.get('openingsRev'))?.value as Record<string, number> | undefined) ?? {}) };
  let changed = false;
  for (const def of BUILTIN_OPENINGS) {
    const last = Math.max(0, ...(def.updates ?? []).map((u) => u.rev));
    if (!last || (revs[def.id] ?? 0) >= last) continue;
    const o = await db.openings.get(def.id);
    if (o) {
      const root = treeOf(o);
      let touched = false;
      let archived: boolean | undefined;
      for (const u of def.updates!.filter((x) => x.rev > (revs[def.id] ?? 0))) {
        if (u.pgn) {
          for (const l of lines(parsePgn(u.pgn).root)) {
            try { if (addLine(root, l)) touched = true; } catch { /* ligne devenue illégale : ignorée */ }
          }
        }
        if (u.removeRoot?.length) {
          // Ces lignes vivent désormais dans une ouverture archivée (créée par ensureOpenings).
          const before = root.children.length;
          root.children = root.children.filter((c) => !u.removeRoot!.includes(c.san));
          if (root.children.length !== before) touched = true;
        }
        if (u.archived !== undefined) archived = u.archived;
      }
      if (touched) {
        const builtin = (builtinChecks as Record<string, Record<string, MoveCheck>>)[def.id] ?? {};
        await saveTree(def.id, root, { ...builtin, ...o.checks });
      }
      if (archived !== undefined && !!o.archived !== archived) await db.openings.update(def.id, { archived });
    }
    revs[def.id] = last;
    changed = true;
  }
  if (changed) await db.meta.put({ key: 'openingsRev', value: revs });
}

/** Range une ouverture dans les Archives, ou l'en ressort. */
export async function setArchived(id: string, archived: boolean) {
  await db.openings.update(id, { archived });
}

/** Identifiants des ouvertures archivées. */
export async function archivedIds(): Promise<Set<string>> {
  return new Set((await db.openings.toArray()).filter((o) => o.archived).map((o) => o.id));
}

/** Mes ouvertures actives (hors Archives), éventuellement d'une couleur. */
export async function activeOpenings(color?: 'w' | 'b'): Promise<Opening[]> {
  return (await db.openings.toArray()).filter((o) => !o.archived && (!color || o.color === color));
}

/** Enregistre un nouvel arbre pour une ouverture et resynchronise cartes et trous. */
export async function saveTree(id: string, root: RepNode, checks?: Record<string, MoveCheck>) {
  const o = await db.openings.get(id);
  if (!o) throw new Error('ouverture introuvable');
  await db.openings.update(id, {
    pgn: toPgn(root, { Event: o.name, Orientation: o.color === 'w' ? 'white' : 'black' }),
    checks: checks ?? o.checks, updatedAt: Date.now(),
  });
  await syncDrillCards(id);
  // Les trous désormais couverts par le répertoire disparaissent.
  const idx = buildIndex(root);
  const holes = await db.holes.where('openingId').equals(id).toArray();
  await db.holes.bulkDelete(holes.filter((h) => idx.get(h.key)?.moves.size).map((h) => h.id!));
}

/** Une carte par position du répertoire où c'est à moi de jouer. */
export async function syncDrillCards(id: string) {
  const o = await db.openings.get(id);
  if (!o) return;
  const positions = drillPositions(treeOf(o), o.color);
  const byKey = new Map(positions.map((p) => [p.key, p]));
  await db.transaction('rw', db.cards, async () => {
    const existing = await db.cards.where('openingId').equals(id).filter((c) => c.kind === 'drill').toArray();
    const have = new Set<string>();
    for (const c of existing) {
      const p = byKey.get(c.key!);
      if (!p) { await db.cards.delete(c.id!); continue; }
      have.add(c.key!);
      await db.cards.update(c.id!, {
        accept: p.accept, acceptSan: p.acceptSan, path: p.path, order: p.order,
        bestUci: p.accept[0], bestSan: p.acceptSan.join(' ou '),
      });
    }
    const add: Card[] = positions.filter((p) => !have.has(p.key)).map((p) => ({
      kind: 'drill', gameId: 0, source: 'app', fen: p.fen, myColor: o.color,
      playedUci: '', playedSan: '', bestUci: p.accept[0], bestSan: p.acceptSan.join(' ou '),
      wpBefore: 0, drop: 0, severity: 'ok', step: 0, due: DUE_NEW, createdAt: Date.now(), attempts: [],
      openingId: id, key: p.key, accept: p.accept, acceptSan: p.acceptSan, path: p.path, order: p.order,
    }));
    if (add.length) await db.cards.bulkAdd(add);
  });
}

// ---------------------------------------------------------------- file de révision

async function introducedToday(): Promise<number> {
  const m = (await db.meta.get('drillIntroduced'))?.value as { day: string; count: number } | undefined;
  return m && m.day === dayKey() ? m.count : 0;
}

export async function markIntroduced() {
  const n = await introducedToday();
  await db.meta.put({ key: 'drillIntroduced', value: { day: dayKey(), count: n + 1 } });
}

/** Plafond quotidien de la révision (Réglages) : 10, 15 (défaut), 25 ou 0 = sans limite. */
export async function getReviseCap(): Promise<number> {
  const v = (await db.meta.get('reviseCap'))?.value;
  return typeof v === 'number' ? v : DEFAULT_REVISE_CAP;
}
export const setReviseCap = (n: number) => db.meta.put({ key: 'reviseCap', value: n });

/** Toutes les cartes à revoir (échues + nouvelles positions de répertoire du jour), sans plafond. */
async function dueCards(openingId?: string): Promise<Card[]> {
  const today = dayKey();
  let due = await db.cards.where('due').belowOrEqual(today).sortBy('due');
  let fresh = await db.cards.where('due').equals(DUE_NEW).toArray();
  if (openingId) {
    due = due.filter((c) => c.openingId === openingId);
    fresh = fresh.filter((c) => c.openingId === openingId);
  } else {
    // Le drill quotidien ignore les ouvertures archivées.
    const arch = await archivedIds();
    due = due.filter((c) => !c.openingId || !arch.has(c.openingId));
    fresh = fresh.filter((c) => !c.openingId || !arch.has(c.openingId));
  }
  // Échues : les plus récemment dues d'abord (la Révision les retrie par priorité ; le drill d'une ouverture garde cet ordre).
  due.sort(byRecentDue);
  if (openingId) {
    fresh.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return [...due, ...fresh.slice(0, NEW_DRILL_PER_DAY)];
  }
  // Nouvelles positions : à tour de rôle entre les ouvertures, la moins avancée d'abord (interleaveFresh).
  const introduced: Record<string, number> = {};
  await db.cards.filter((c) => c.kind === 'drill' && c.due !== DUE_NEW).each((c) => { introduced[c.openingId ?? ''] = (introduced[c.openingId ?? ''] ?? 0) + 1; });
  const quota = Math.max(0, NEW_DRILL_PER_DAY - (await introducedToday()));
  return [...due, ...interleaveFresh(fresh, introduced).slice(0, quota)];
}

/** Motifs de l'objectif actif (aucun si l'objectif est désactivé ; le premier objectif par défaut). */
async function goalMotifs(): Promise<Motif[]> {
  const goal = (await db.meta.get('goals'))?.value as GoalState | undefined;
  const goalDef = goal ? (goal.active === null ? null : GOALS[goal.active]) : GOALS[0];
  return goalDef?.motifs ?? [];
}

/**
 * Motif et date de la partie d'où vient chaque carte d'erreur. Le motif n'est pas sur la carte : il vient de l'analyse de
 * la partie (`games[].analysis[].detail.motif`, calculé par Stockfish à l'analyse), retrouvé par le coup joué et le
 * meilleur coup. Sans détail enregistré, il est inconnu.
 */
async function gameInfo(cards: Card[]): Promise<(c: Card) => { motif?: Motif; gameDate?: number }> {
  const ids = [...new Set(cards.filter((c) => (c.kind ?? 'mistake') === 'mistake' && c.gameId).map((c) => c.gameId))];
  const games = new Map((await db.games.bulkGet(ids)).filter((g): g is Game => !!g).map((g) => [g.id!, g]));
  return (c) => {
    const g = games.get(c.gameId);
    return { motif: g?.analysis?.find((a) => a.uci === c.playedUci && a.bestUci === c.bestUci)?.detail?.motif, gameDate: g?.date };
  };
}

/** Toutes les cartes à revoir, dans l'ordre de priorité : motifs de l'objectif, Lis la menace, puis le reste ; à rang égal, les plus récemment dues. */
async function prioritized(): Promise<Card[]> {
  const cards = await dueCards();
  const info = await gameInfo(cards);
  return prioritize(cards, (c) => info(c).motif, await goalMotifs());
}

/** Cartes encore permises aujourd'hui sous le plafond de la révision (Infinity : sans limite). */
export async function reviseAllowanceLeft(): Promise<number> {
  return allowance(await getReviseCap(), reviewedToday(await db.cards.toArray()));
}

/**
 * Mise de côté (P2-17, D-019) : les cartes en retard de plus de 30 jours reçoivent `dormantAt` (une même heure pour tout
 * le passage) ; celles qui ne le sont plus le perdent. Aucun autre champ n'est écrit, aucune carte n'est supprimée. Sans
 * effet si rien n'a changé depuis le dernier passage. Renvoie le nombre de cartes marquées et réactivées.
 */
export async function syncDormant(today = dayKey(), now = Date.now()): Promise<{ marked: number; woken: number }> {
  return db.transaction('rw', db.cards, async () => {
    const { mark, wake } = dormancyChanges(await db.cards.toArray(), today);
    const marked = mark.length ? await db.cards.where('id').anyOf(mark.map((c) => c.id!)).modify({ dormantAt: now }) : 0;
    const woken = wake.length ? await db.cards.where('id').anyOf(wake.map((c) => c.id!)).modify((c) => { delete c.dormantAt; }) : 0;
    return { marked, woken };
  });
}

/**
 * Les cartes du jour réparties entre l'étape « Lis la menace » (au plus 5) et la Révision (les autres), avec les compteurs
 * de la tuile Révision.
 * - Sous le plafond (D-020) : 1 gaffe nouvelle et 1 position nouvelle garanties, puis les révisions par priorité, puis
 *   d'autres nouvelles jusqu'à 2 gaffes et 1 position dans la journée, puis les cartes mises de côté (`dailyQueue`).
 *   Une carte de gaffe jamais tentée est une nouvelle, jamais une révision ; elle attend en réserve.
 * - Sans limite : comme avant P2-19, toutes les cartes échues (gaffes jamais tentées comprises) et jusqu'à 10 nouvelles
 *   positions.
 * `waiting` : révisions qui attendent les jours suivants ; `reserve` : nouvelles qui attendent (gaffes jamais tentées,
 * positions jamais présentées) ; `dormant` : cartes mises de côté qui ne reviennent pas aujourd'hui.
 */
async function todaySplit() {
  await syncDormant();
  const today = dayKey();
  const [cards, intro, cap, arch] = await Promise.all([db.cards.toArray(), introducedToday(), getReviseCap(), archivedIds()]);
  const left = allowance(cap, reviewedToday(cards, today));
  const threatDone = reviewedToday(cards.filter((c) => c.kind === 'threat'), today);
  const active = cards.filter((c) => !c.openingId || !arch.has(c.openingId));
  const freshBlunders = active.filter(isFreshBlunder);
  const freshDrills = active.filter((c) => c.due === DUE_NEW);
  let list: Card[];
  let waiting = 0;
  let dormant = 0;
  if (left === Infinity) {
    list = await prioritized();
  } else {
    const info = await gameInfo(freshBlunders);
    const goal = await goalMotifs();
    const due = prioritize(active.filter((c) => c.due !== DUE_NEW && c.due <= today && !isFreshBlunder(c)), (c) => info(c).motif, goal);
    const introduced: Record<string, number> = {};
    for (const c of active) if (c.kind === 'drill' && c.due !== DUE_NEW) introduced[c.openingId ?? ''] = (introduced[c.openingId ?? ''] ?? 0) + 1;
    const q = dailyQueue({
      reviews: due.filter((c) => !isDormant(c)), dormant: due.filter(isDormant),
      blunders: orderFreshBlunders(freshBlunders.filter((c) => c.due <= today), info, [...new Set([...goal, ...SAFETY_MOTIFS])]),
      drills: interleaveFresh(freshDrills, introduced),
      left, shown: { blunder: blundersShownToday(cards, today), drill: intro },
    });
    list = q.today;
    waiting = q.reviewsLeft;
    dormant = q.dormantLeft;
  }
  const taken = new Set(list.map((c) => c.id));
  const reserve = [...freshBlunders, ...freshDrills].filter((c) => !taken.has(c.id)).length;
  return { ...splitThreat(list, threatDone), waiting, dormant, reserve };
}

/**
 * Cartes à revoir aujourd'hui. Avec `openingId` : cette ouverture seulement (drill), sans plafond, les plus récemment
 * dues d'abord, puis jusqu'à 10 nouvelles positions. Sinon : plafond quotidien (Réglages), d'abord les cartes des motifs
 * de l'objectif, puis « Lis la menace », puis le reste (à rang égal, les plus récemment dues), avec 1 gaffe nouvelle et 1
 * position nouvelle garanties, et 3 nouvelles au plus par jour (D-020) ; le reste attend les jours suivants. `only: 'threat'` : l'étape « Lis la menace »
 * (au plus 5 positions) ; sans `only` : la Révision, sans ces positions-là.
 */
export async function reviewQueue(openingId?: string, opts: { only?: 'threat' } = {}): Promise<Card[]> {
  if (openingId) return dueCards(openingId);
  const split = await todaySplit();
  return opts.only === 'threat' ? split.threat : split.revise;
}

/**
 * Révision (sans les « Lis la menace » du jour), « Lis la menace » (au plus 5), révisions des jours suivants (« à
 * réviser »), nouvelles en réserve (gaffes jamais tentées, positions jamais présentées) et cartes mises de côté qui ne
 * reviennent pas aujourd'hui.
 */
export async function reviewCounts(): Promise<{ today: number; waiting: number; threat: number; dormant: number; reserve: number }> {
  const split = await todaySplit();
  return { today: split.revise.length, waiting: split.waiting, threat: split.threat.length, dormant: split.dormant, reserve: split.reserve };
}

// ---------------------------------------------------------------- suivi du répertoire (toutes les parties)

export interface RepertoireInfo {
  /** Ouverture de mon répertoire suivie (au moins un coup du livre), sinon absent. */
  repOpeningId?: string;
  /** Première sortie du répertoire (null : toute la partie dans le livre) ; absent si je n'ai pas de répertoire de cette couleur. */
  bookExit?: BookExit | null;
}

/**
 * Jusqu'où une partie a suivi mon répertoire actif de sa couleur. S'il y a plusieurs ouvertures,
 * on garde celle suivie le plus longtemps.
 */
export function repertoireInfoWith(openings: Opening[], g: Pick<Game, 'startFen' | 'uci' | 'myColor'>): RepertoireInfo {
  let best: RepertoireInfo | null = null;
  let bestLen = -1;
  for (const o of openings) {
    if (o.archived || o.color !== g.myColor) continue;
    const exit = findBookExit(buildIndex(treeOf(o)), g.startFen, g.uci, o.color);
    const len = exit === null ? Infinity : exit.ply;
    if (len > bestLen) { bestLen = len; best = { bookExit: exit, ...(len > 0 ? { repOpeningId: o.id } : {}) }; }
  }
  return best ?? {};
}

export async function repertoireInfo(g: Pick<Game, 'startFen' | 'uci' | 'myColor'>): Promise<RepertoireInfo> {
  return repertoireInfoWith(await db.openings.toArray(), g);
}

// ---------------------------------------------------------------- partie à thème

/** Calcule la sortie du répertoire d'une partie à thème et enregistre un éventuel trou. */
export async function recordBookExit(gameId: number): Promise<Game | undefined> {
  const g = await db.games.get(gameId);
  if (!g?.openingId) return g;
  const o = await db.openings.get(g.openingId);
  if (!o) return g;
  const exit = findBookExit(buildIndex(treeOf(o)), g.startFen, g.uci, o.color);
  await db.games.update(gameId, { bookExit: exit });
  if (exit?.by === 'opponent' && !new Chess(exit.fenAfter).isGameOver()) {
    const key = fenKey(exit.fenAfter);
    const prev = await db.holes.where('[openingId+key]').equals([o.id, key]).first();
    if (prev) await db.holes.update(prev.id!, { count: prev.count + 1, gameId });
    else {
      const r = await stockfish.analyse(exit.fenAfter, 1000);
      const bestSan = r.bestMove ? new Chess(exit.fenAfter).move({ from: r.bestMove.slice(0, 2), to: r.bestMove.slice(2, 4), promotion: r.bestMove[4] }).san : null;
      const hole: Hole = {
        openingId: o.id, key, fen: exit.fenAfter, path: g.san.slice(0, exit.ply + 1), oppSan: exit.playedSan,
        bestUci: r.bestMove, bestSan, gameId, count: 1, createdAt: Date.now(),
      };
      await db.holes.add(hole);
    }
  }
  return db.games.get(gameId);
}

// ---------------------------------------------------------------- vérification Stockfish (navigateur)

/** Perte (cp) de chacun de mes coups non encore vérifiés. */
export async function checkMyMoves(
  root: RepNode, o: Pick<Opening, 'color' | 'checks'>, onProgress?: (d: number, t: number) => void, ms = 800,
): Promise<Record<string, MoveCheck>> {
  const checks = { ...o.checks };
  const todo = myMoves(root, o.color).filter((m) => !checks[checkKey(m.fen, m.uci)]);
  let done = 0;
  onProgress?.(0, todo.length);
  for (const m of todo) {
    const best = await stockfish.analyse(m.fen, ms);
    let loss = 0;
    let bestSan = m.san;
    if (best.bestMove && best.bestMove !== m.uci) {
      const mine = await stockfish.analyse(m.fen, ms, m.uci);
      loss = Math.max(0, evalToCp(best.eval as Eval) - evalToCp(mine.eval as Eval));
      bestSan = new Chess(m.fen).move({ from: best.bestMove.slice(0, 2), to: best.bestMove.slice(2, 4), promotion: best.bestMove[4] }).san;
    }
    checks[checkKey(m.fen, m.uci)] = { loss, bestSan, depth: 0 };
    onProgress?.(++done, todo.length);
  }
  return checks;
}

/** Perte maximale de mes coups sur une ligne (undefined si un coup n'est pas vérifié). */
export function lineLoss(o: Pick<Opening, 'color' | 'checks'>, sans: string[], startFen?: string) {
  const c = new Chess(startFen);
  let max = 0;
  const bad: string[] = [];
  for (const s of sans) {
    const fen = c.fen();
    const m = c.move(s);
    if (fen.split(' ')[1] !== o.color) continue;
    const r = o.checks[checkKey(fen, m.from + m.to + (m.promotion ?? ''))];
    if (!r) return { max: undefined, bad };
    if (r.loss > MAX_LOSS_CP) bad.push(`${m.san} (−${r.loss} cp, Stockfish : ${r.bestSan})`);
    max = Math.max(max, r.loss);
  }
  return { max, bad };
}

// ---------------------------------------------------------------- mode Leçon

export interface LessonProgress { blocksDone: number; done: boolean; at: number }

export async function getLessonProgress(): Promise<Record<string, LessonProgress>> {
  return ((await db.meta.get('openingLessons'))?.value as Record<string, LessonProgress>) ?? {};
}

export async function saveLessonProgress(id: string, p: LessonProgress) {
  const all = await getLessonProgress();
  const prev = all[id];
  all[id] = { blocksDone: Math.max(prev?.blocksDone ?? 0, p.blocksDone), done: !!(prev?.done || p.done), at: p.at };
  await db.meta.put({ key: 'openingLessons', value: all });
}

/**
 * Les coups appris en leçon entrent dans le drill : leurs cartes « nouvelles » sont programmées pour demain
 * (sans compter dans le quota de nouvelles positions du jour). Renvoie le nombre de cartes introduites.
 */
export async function introduceDrillCards(openingId: string, fens: string[]): Promise<number> {
  const due = addDays(dayKey(), INTERVALS[0]);
  let n = 0;
  for (const fen of fens) {
    const card = await db.cards.where('[openingId+key]').equals([openingId, fenKey(fen)]).first();
    if (card && card.due === DUE_NEW) { await db.cards.update(card.id!, { due, step: 0 }); n++; }
  }
  return n;
}
