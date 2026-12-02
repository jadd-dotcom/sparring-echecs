# Tests automatiques

Mis à jour le 01/12/2026 (P2-19).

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

## Parcours d'import Chess.com, `tests/chesscom.cjs` (P2-15)

Ce parcours ne fait pas partie du contrôle `build`. Il se lance à la main sur `vite preview`, avec des réponses de l'API
enregistrées (`tests/fixtures/chesscom`).

**Symptôme.** Échec intermittent « locator.waitFor: Timeout 60000ms exceeded » sur le message « … importées », vu par
Codex : 1 échec sur 3 sur `main` et 3 sur 3 sur la branche de la PR #56, autour de 73 s.

**Cause prouvée.** L'import est un calcul long, limité par le processeur, et le test lui laissait un délai fixe de 60 s.
- Pour chacune des 168 parties, l'appli rejoue la partie sur l'index de chaque ouverture de la couleur, avec chess.js
  (`repertoireInfoWith`, `src/openings.ts:259-269`).
- Profil CPU d'un import : 18,7 s au total, dont environ 15 s dans chess.js (`_attacked`, `_moves`, `_pieceKey`…).
- La durée suit la vitesse du processeur, au même rythme sur `main` et sur la PR #56 :

  | Processeur | `main` | PR #56 |
  |---|---|---|
  | normal | 17,6 s | 19,6 s |
  | 3 fois plus lent | 53,4 s | 50,6 s |
  | 4 fois plus lent | 67,2 s | 68,1 s |

  Sur une machine environ 3,4 fois plus lente ou chargée, le délai de 60 s est dépassé.
- En 10 lancements alternés par build ici, l'import a duré en moyenne 19,6 s sur `main` (10 réussis sur 10) et 19,8 s
  sur la PR #56 (9 réussis sur 10). L'échec n'était pas l'import : c'était une course sur le champ du niveau (voir plus bas).

**Corrections.**
- **Attente de l'import** : le test suit sa progression (parties enregistrées, texte de progression, requêtes) au lieu d'un
  délai fixe. Il échoue aussitôt si l'appli affiche une nouvelle erreur, et il échoue aussi si rien n'avance pendant 60 s
  ou au-delà de 10 minutes.
  - Vérifié : avec un processeur 4 fois plus lent, l'import passe en 75 s sur les deux builds ;
  - avec une requête bloquée, le test échoue en 65 s avec « aucune progression depuis 60 s ».
- **Diagnostic en cas d'échec** : `cc-echec-import.json` et `cc-echec-import.png` contiennent le message, la progression,
  les parties en base, le pseudo, les mois importés, les requêtes à l'API et celles encore en cours, ainsi que les erreurs
  JavaScript et de console.
- **Course sur le niveau** : le champ « Mon niveau » est rempli après le chargement du profil, comme dans
  `tests/settings.cjs`. Avant, la valeur chargée pouvait écraser la saisie : « Niveau réglé à 1000 » n'apparaissait pas
  (1 échec sur 20 lancements ici).

## Rapport pour Claude, `tests/report.cjs` (P2-15)

Le test cherchait la réponse « ce que je pensais » saisie uniquement dans la section « Mes coups les plus coûteux ». Or
cette section ne montre la réponse que si le coup commenté fait partie de la sélection, ce qui dépend des parties jouées.
Le test vérifie maintenant chaque réponse saisie, avec son libellé et son texte exacts, dans le PGN annoté de sa partie :
`Je pensais : <réponse> — « <texte> »` (`src/lib/report/buildReport.ts:150`). Les 5 parties du rapport y sont toujours
annotées. La vérification est plus stricte qu'avant : toutes les réponses saisies, et non une seule.

## Mise de côté des cartes en retard (P2-17)

- Unitaires : seuil (30 jours non, 31 oui), nouvelles positions jamais concernées, retour sous le plafond, aucun retour au
  plafond, carte revenue puis réussie ou ratée, « sans limite » (`src/lib/dailyPlan.test.ts`, `src/reviewQueue.test.ts`).
- Base au schéma actuel remplie de 827 cartes : même nombre après le marquage, aucun champ existant modifié, base relue
  avec la déclaration d'avant P2-17 (`src/dbMigration.test.ts`).
- Sauvegarde : export puis import, `dormantAt` compris ; sauvegarde d'avant P2-17 (`src/db.test.ts` et
  `tests/settings.cjs`, par l'écran Réglages).
- Tuile Révision et texte de Réglages : `tests/today.cjs`.
- Retour arrière réel, vérifié une fois hors CI : nouvelle version, puis build de `main` sur la même origine et le même
  profil de navigateur, puis de nouveau la nouvelle version. Le build de `main` relit les cartes à l'identique et les
  affiche comme échues ; une carte qu'il révise reprend le cycle normal au retour.

## Dosage des nouvelles cartes (P2-19)

- Unitaires (`src/lib/dailyPlan.test.ts`) : aucune révision, révisions au-dessus du plafond (les 2 garanties passent),
  plus de gaffes nouvelles que de places, aucune gaffe nouvelle, aucune position nouvelle, 3 nouvelles déjà présentées,
  ordre des gaffes nouvelles, carte jamais tentée jamais mise de côté.
- Base simulée (`src/reviewQueue.test.ts`) : mêmes cas sur IndexedDB ; carte tentée puis ratée devenue révision ; « sans
  limite » ; base de 838 cartes comme l'export du 01/12/2026 : nombre et champs identiques avant et après le premier
  calcul de la file.
- Tuile Révision (quatre nombres) et texte de Réglages : `tests/today.cjs`.
