// Bilan de fin de révision (fonction pure, P2-16) : chaque carte présentée compte une fois, et une seule.
// « juste » : réussie ; « à retravailler » : ratée, ou passée après un essai raté (déjà enregistré : elle revient demain) ;
// « passée » : passée sans aucun essai.

/** Issue d'une carte présentée. */
export type CardOutcome = 'ok' | 'ko' | 'skipped' | 'skipped-after-fail';

export interface ReviseTally { ok: number; ko: number; skipped: number; presented: number }

/** Bilan : ok + ko + skipped = presented (nombre de cartes présentées). */
export function tallyOutcomes(outcomes: readonly CardOutcome[]): ReviseTally {
  const t: ReviseTally = { ok: 0, ko: 0, skipped: 0, presented: outcomes.length };
  for (const o of outcomes) {
    if (o === 'ok') t.ok++;
    else if (o === 'skipped') t.skipped++;
    else t.ko++;   // 'ko' et 'skipped-after-fail'
  }
  return t;
}

/** Issue d'une carte passée : après un essai raté, elle compte « à retravailler ». */
export const skipOutcome = (failedBefore: boolean): CardOutcome => (failedBefore ? 'skipped-after-fail' : 'skipped');

/** Texte du bilan : « 6 justes · 8 à retravailler · 1 passée » (la partie « passée » seulement s'il y en a). */
export function tallyText(t: ReviseTally): string {
  const parts = [`${t.ok} juste${t.ok > 1 ? 's' : ''}`, `${t.ko} à retravailler`];
  if (t.skipped) parts.push(`${t.skipped} passée${t.skipped > 1 ? 's' : ''}`);
  return parts.join(' · ');
}
