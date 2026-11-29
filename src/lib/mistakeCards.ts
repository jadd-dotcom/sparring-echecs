// Cartes d'erreur créées après l'analyse d'une partie (fonction pure) : les gaffes seulement, 3 au plus, la sécurité des
// pièces d’abord (décision du propriétaire du 29/11/2026, D-013). Les autres erreurs restent visibles dans la revue de partie.
import type { MoveAnalysis } from '../db';
import type { Motif } from './report/motifs';

/** Cartes d'erreur au plus par partie analysée. */
export const MAX_CARDS_PER_GAME = 3;
/** Motifs de la sécurité des pièces, choisis en premier. */
export const SAFETY_MOTIFS: readonly Motif[] = ['piece-en-prise', 'menace-ignoree'];

/**
 * Coups qui deviennent des cartes : gaffes avec un meilleur coup connu ; d'abord « pièce en prise » et « menace ignorée »,
 * puis les autres ; dans chaque groupe, la plus grosse perte d'abord (à perte égale, le premier coup de la partie).
 * Rendus dans l'ordre de la partie.
 */
export function pickCardMoves(analysis: MoveAnalysis[], max = MAX_CARDS_PER_GAME): MoveAnalysis[] {
  const safety = (a: MoveAnalysis) => (a.detail && SAFETY_MOTIFS.includes(a.detail.motif) ? 0 : 1);
  return analysis
    .filter((a) => a.severity === 'blunder' && !!a.bestUci)
    .sort((a, b) => safety(a) - safety(b) || b.drop - a.drop || a.ply - b.ply)
    .slice(0, Math.max(0, max))
    .sort((a, b) => a.ply - b.ply);
}
