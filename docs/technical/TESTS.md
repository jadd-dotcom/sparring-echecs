# Tests automatiques

Mis à jour le 29/11/2026 (P2-12).

## Contrôle `build` (CI)

Chaque pull request et chaque push sur `main` lancent `.github/workflows/deploy.yml` : lint, `npm test` (Vitest), build, puis
les parcours critiques `tests/ci-critical.cjs` (Playwright, iPad paysage émulé, sans réseau) sur `vite preview`.

| Parcours | Ce qui est vérifié |
|---|---|
| Séance Aujourd'hui | 5 étapes ; « Continuer » ouvre l'échauffement |
| 10 coups contre Maia | une partie comptée : à chacun de mes 10 coups, Maia répond |
| Bloc de leçon | le bloc 1 de l'Anglaise rejoué sans erreur : « Bloc réussi » |
| Ligne jouée | une ligne du Londres jouée jusqu'au bout sans erreur |
| Carte de révision | une carte réussie du premier coup |

Lancer en local : `npm run build`, `npx vite preview --port 4173 &`, puis `node tests/ci-critical.cjs <dossier>`.

## Parcours « 10 coups contre Maia » (P2-12)

**Symptôme.** Échecs intermittents « ÉCHEC: coup N : à moi de jouer » (coup 6 sur l'exécution n°191, coup 10 sur la n°193),
environ 0,6 s après le coup précédent, sans attendre le délai de 30 s de la boucle.

**Cause prouvée.** Le test jouait pour moi un coup sans prise choisi par position dans la liste des coups légaux
(`ms[i % ms.length]`) : en pratique a3, b3, c3, d3, e4, f4 ou g3, h3, qui découvrent le roi. Maia choisit ses coups au hasard
selon ses probabilités (`src/lib/maiaPick.ts`) et matait parfois avant mon 10e coup (ex. 1.a3 d5 2.b3 e5 3.c3 d4 4.d3 dxc3
5.e4 Bc5 6.g3 Qf6 7.h3 Qxf2#). La partie est alors terminée et la partie en cours effacée (`src/game.ts:80`) : la boucle
d'attente sort aussitôt (`g` vaut `null`) et l'assertion échoue.

Preuves :
- **300 parties simulées** contre la vraie Maia (même Elo, même règle de choix), sur le build de `main` : 21 se terminent
  par un mat de Maia dans la fenêtre du test (coups 6 à 10), soit 7 %. Répartition : coup 6 : 1, coup 8 : 2, coup 9 : 13,
  coup 10 : 5 ;
- **70 lancements du parcours d'origine** en local : 2 échecs (coups 8 et 9). L'état enregistré est le même dans les deux
  cas : « partie terminée : 0-1, Échec et mat », écran `#/comment/1`, indicateur de trait absent ;
- **journal de l'exécution n°193** : « coup 10 » échoue 0,63 s après « coup 9 », au rythme normal d'un coup. L'attente de
  30 s n'a donc pas couru.

**Correction.** Mes coups sont désormais le meilleur coup de Stockfish (crochet de test `__sfBest`, 100 ms), sans jamais
jouer un coup qui termine la partie. Résultats après correction :
- 300 parties simulées, aucune fin avant le 10e coup ;
- 30 lancements consécutifs du parcours, 30 réussis.

**Diagnostic en cas d'échec.** Le parcours écrit dans `<dossier>/ci-critical-echec.json` la position (FEN et coups),
l'indicateur de trait affiché, le statut de la partie (en cours, ou terminée avec résultat et motif), l'URL et le temps
écoulé. Il enregistre aussi une capture `ci-critical-echec.png`, et le même état est imprimé dans le journal du CI.

**Effet de P2-10.** Aucun mis en évidence. Sur le build d'avant P2-10 (`717d6b4`), 11 parties sur 300 se terminent dans
la fenêtre du test (3,7 %), contre 21 sur 300 (7 %) sur `main`. L'écart n'est pas significatif (z ≈ 1,8). Le mécanisme ne
dépend pas de l'affichage : c'est le tirage du coup de Maia qui décide, et l'échec ne dépend d'aucun délai (aucune attente
n'expire).
