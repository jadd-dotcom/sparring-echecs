# P2-20 — Habillage Sobre de l’écran de partie

## Captures

Les captures proviennent du build de production dans Chromium, à un pixel d’image par pixel CSS. La partie à thème « Londres en défense » et les compteurs d’Entraînement utilisent des données de test. L’échiquier affiche le jeu Relief.

| Écran | Thème | iPad portrait 820 × 1180 | iPad paysage 1180 × 820 |
|---|---|---|---|
| Partie en cours | Sombre | [PNG](captures/partie-portrait.png) | [PNG](captures/partie-paysage.png) |
| Partie en cours | Clair | [PNG](captures/partie-portrait-clair.png) | [PNG](captures/partie-paysage-clair.png) |
| Message de partie | Sombre | [Chargement de Maia](captures/message-portrait.png) | [Refus de nulle](captures/message-paysage.png) |
| Fin de partie après confirmation d’abandon | Sombre | [PNG](captures/fin-de-partie.png) | — |
| Entraînement, tuile Révision à quatre compteurs | Sombre | [PNG](captures/revision-quatre-compteurs-portrait.png) | [PNG](captures/revision-quatre-compteurs-paysage.png) |

## Présentation et écarts avec P2-11

Les panneaux des joueurs et des coups reçoivent un fond Ardoise et un liseré intérieur. Les boutons d’action et d’assistance utilisent les surfaces mates de Sobre. Le coup sélectionné et le texte du trait utilisent l’accent. Les coups courts ont une largeur tactile minimale de 44 px.

La maquette montre un seul état prêt à jouer. L’application utilise les mêmes traitements dans ses états réels, dont le chargement, l’historique et la boîte de confirmation. Les liserés sont intérieurs pour garder les positions et les dimensions de référence. Les pastilles courtes occupent plus de largeur que dans la maquette. La répartition des coups à l’intérieur de l’historique peut donc changer. Le contour et le fond de danger distinguent Abandonner, qui garde sa confirmation en deux appuis.

Entraînement affiche « 15 cartes aujourd’hui · 57 à réviser ensuite · 460 en réserve · 3 mises de côté » sur deux lignes aux deux formats. Le texte est entièrement dans la tuile de 388 × 148 px en portrait et de 463 × 123 px en paysage. Ces mesures étaient déjà correctes sur `main` et l’écran conserve son habillage.

## Messages de partie

En portrait sur `main`, les panneaux de chargement et de refus de nulle commençaient à y = 1164 px. Une partie du texte tombait sous le bord à 1180 px. Sur la branche, ils utilisent l’espace libre à droite du bouton « Jouer », dans la même rangée. Le panneau ne recouvre ni le bouton de retour ni l’échiquier. On lit le message sans défiler et les boutons restent en place à son apparition. La même disposition garde le refus visible lorsqu’un résultat d’assistance est ouvert. Sur les écrans de moins de 700 px de large, les messages restent dans le flux existant.

En paysage, les messages étaient déjà visibles en bas de la colonne droite. Le chargement et le refus restent à cet emplacement. La carte de résultat s’affiche dans l’écran de commentaire après confirmation de l’abandon et est visible dans les deux orientations.

| Format | Message | Intervalle vertical avant | Intervalle vertical après |
|---|---|---:|---:|
| Portrait | Chargement Maia | 1164–1234 px | 18–42 px |
| Portrait | Refus de nulle | 1164–1214 px | 18–35 px |
| Paysage | Chargement Maia | 726–796 px | 726–796 px |
| Paysage | Refus de nulle | 746–796 px | 746–796 px |
| Portrait | Fin de partie | 64–217 px | 64–217 px |
| Paysage | Fin de partie | 70–223 px | 70–223 px |

Le chargement est observé en retenant brièvement le démarrage du worker dans le navigateur de test, puis en le laissant charger Maia. Le refus et le résultat sont déclenchés par les commandes de l’interface avec le moteur réel.

## Géométrie avant et après

Rectangles en pixels CSS (`x · y · largeur × hauteur`), arrondis au centième, pour une partie à thème prête à jouer. Les valeurs sont identiques sur `main` (`9262c63`) et sur P2-20. La comparaison des 12 scénarios de `play-layout.cjs` couvre aussi les parties comptées, la navigation et l’historique de 60 coups sur iPad et iPhone. Les rectangles du plateau, des joueurs, de l’historique, des actions et de l’assistance concordent dans les 12 cas.

| Élément | Portrait avant = après | Paysage avant = après |
|---|---|---|
| Échiquier | `16 · 125,48 · 788 × 788` | `32 · 70 · 740 × 740` |
| Annuler la partie | `16 · 1007,48 · 260 × 44` | `804 · 715,47 · 116,62 × 44` |
| Proposer nulle | `280 · 1007,48 · 260 × 44` | `924,62 · 715,47 · 116,62 × 44` |
| Abandonner | `544 · 1007,48 · 260 × 44` | `1045,25 · 715,47 · 118,75 × 44` |
| Indice | `16 · 1084,75 · 260 × 44` | `804 · 663,47 · 105,42 × 44` |
| Qu’est-ce qu’il menace ? | `280 · 1084,75 · 260 × 44` | `913,42 · 663,47 · 141,17 × 44` |
| Reprendre mon coup | `544 · 1084,75 · 260 × 44` | `1058,59 · 663,47 · 105,41 × 44` |

La plus petite cible mesurée est de **44 × 44 px**. En paysage, les commandes ont aussi les mêmes rectangles qu’avant pendant le chargement et après un refus. En portrait, elles gardent les rectangles de la partie prête à jouer dans ces deux états.

## Contrastes

Rapports WCAG minimaux, calculés sur les couleurs rendues par Chromium dans les deux orientations. Les commandes désactivées sont exclues.

| Texte | Sombre | Clair |
|---|---:|---:|
| Contexte et mentions secondaires | 9,34:1 | 6,24:1 |
| Joueurs | 14,26:1 | 14,67:1 |
| « à toi de jouer » | 10,52:1 | 7,94:1 |
| Coups ordinaires et commandes neutres | 12,68:1 | 12,13:1 |
| Coup sélectionné | 10,38:1 | 7,85:1 |
| Abandonner | 10,03:1 | 7,93:1 |
| Chargement Maia | 14,26:1 | 14,67:1 |
| Refus de nulle | 10,52:1 | 7,94:1 |

## Commandes et limites

| Commande | Résultat local |
|---|---|
| `npm run lint` | Code 0, quatre avertissements existants `react-refresh/only-export-components` |
| `npx tsc -b` | Code 0 |
| `npm test` | Code 0, 551 tests réussis dans 54 fichiers |
| `npm run build` | Code 0, 134 entrées au précache |
| `node tests/ci-critical.cjs` | Code 0, cinq parcours réussis |
| `node tests/play-layout.cjs` | Code 0, 12 scénarios et refus de nulle visible avec une aide ouverte en portrait iPad |
| `node tests/ingame.cjs` | Code 0, navigation, sons, confirmation d’abandon et assistance |

Le seul script modifié est `tests/play-layout.cjs`. Safari, la PWA installée sur l’iPad du propriétaire, VoiceOver et les tailles de texte agrandies du système restent non vérifiés.
