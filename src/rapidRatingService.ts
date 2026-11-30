// Chargeur du classement Chess.com Rapid pour l'écran Aujourd'hui (lecture seule) : parties importées de Chess.com
// (index `source` de la table games), résumé calculé par src/lib/rapidRating.ts. Contrat : docs/technical/CONTRACTS.md.
import { db } from './db';
import { rapidSummary, type RapidSummary } from './lib/rapidRating';

/** Dernier classement Rapid importé, paliers et écart sur 30 jours ; `{ status: 'none' }` sans partie Rapid importée. */
export async function loadRapidSummary(now = Date.now()): Promise<RapidSummary> {
  const games = await db.games.where('source').equals('chesscom').toArray();
  return rapidSummary(games, now);
}
