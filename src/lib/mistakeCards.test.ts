// Cartes d'erreur après une partie : les gaffes seulement, 3 au plus, la sécurité des pièces d'abord (P2-08, D-013).
import { describe, expect, it } from 'vitest';
import type { MoveAnalysis } from '../db';
import type { Motif } from './report/motifs';
import { MAX_CARDS_PER_GAME, pickCardMoves } from './mistakeCards';

const mv = (ply: number, severity: MoveAnalysis['severity'], drop: number, motif?: Motif, bestUci: string | null = 'e2e4'): MoveAnalysis => ({
  ply, san: 'x', uci: `u${ply}`, bestUci, bestSan: bestUci, wpBefore: 50, wpAfter: 50 - drop, drop, severity,
  ...(motif ? { detail: { depth: 12, bestLine: '', bestMaterial: 0, refutation: '', refutationMaterial: 0, motifs: [motif], motif } } : {}),
});
const plies = (xs: MoveAnalysis[]) => xs.map((a) => a.ply);

describe('cartes d’erreur créées après une partie', () => {
  it('partie sans gaffe : aucune carte (les erreurs et imprécisions restent dans la revue)', () => {
    expect(pickCardMoves([mv(0, 'ok', 0), mv(2, 'inaccuracy', 12), mv(4, 'mistake', 25, 'piece-en-prise')])).toEqual([]);
    expect(pickCardMoves([])).toEqual([]);
  });
  it('plus de 3 gaffes : 3 cartes, « pièce en prise » et « menace ignorée » d’abord, puis la plus grosse perte', () => {
    expect(MAX_CARDS_PER_GAME).toBe(3);
    const a = [mv(4, 'blunder', 60, 'gain-rate'), mv(10, 'blunder', 35, 'piece-en-prise'), mv(14, 'blunder', 80, 'mat-ouvert'),
      mv(20, 'blunder', 31, 'menace-ignoree'), mv(24, 'blunder', 45, 'autre'), mv(30, 'mistake', 28, 'piece-en-prise')];
    // sécurité : 10 (35) et 20 (31) ; puis par perte : 14 (80) ; rendues dans l'ordre de la partie
    expect(plies(pickCardMoves(a))).toEqual([10, 14, 20]);
  });
  it('plus de 3 gaffes de sécurité : les 3 plus coûteuses ; à perte égale, la première de la partie', () => {
    const a = [mv(2, 'blunder', 40, 'piece-en-prise'), mv(6, 'blunder', 90, 'menace-ignoree'), mv(8, 'blunder', 40, 'piece-en-prise'),
      mv(12, 'blunder', 55, 'piece-en-prise'), mv(16, 'blunder', 99, 'mat-rate')];
    expect(plies(pickCardMoves(a))).toEqual([2, 6, 12]);
  });
  it('gaffe sans motif calculé : traitée comme les autres gaffes ; gaffe sans meilleur coup : pas de carte', () => {
    expect(plies(pickCardMoves([mv(3, 'blunder', 50), mv(5, 'blunder', 70, undefined, null), mv(7, 'blunder', 40, 'menace-ignoree')]))).toEqual([3, 7]);
  });
  it('3 gaffes ou moins : toutes', () => {
    expect(plies(pickCardMoves([mv(9, 'blunder', 30, 'autre'), mv(1, 'blunder', 30, 'gain-rate')]))).toEqual([1, 9]);
  });
});
