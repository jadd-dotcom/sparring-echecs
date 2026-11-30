# P2-18 — Habillage Sobre d’Entraînement et retouches d’Aujourd’hui

## Captures

Captures du build de production local dans Chromium, avec un pixel d’image par pixel CSS. Les profils de test utilisent des données fictives. Les quatre captures d’Entraînement affichent « 15 cartes aujourd’hui · 170 en attente (jours suivants) · 75 mises de côté », calculé par l’application sur des cartes de test.

| Écran | Thème et profil | Portrait 820 × 1180 | Paysage 1180 × 820 |
|---|---|---|---|
| Entraînement | Sombre, trois compteurs | [PNG](captures/entrainement-portrait.png) | [PNG](captures/entrainement-paysage.png) |
| Entraînement | Clair, trois compteurs | [PNG](captures/entrainement-portrait-clair.png) | [PNG](captures/entrainement-paysage-clair.png) |
| Aujourd’hui | Sombre, 490 Rapid | [PNG](captures/aujourdhui-portrait-490.png) | [PNG](captures/aujourdhui-paysage-490.png) |
| Aujourd’hui | Sombre, 650 Rapid | — | [PNG](captures/aujourdhui-paysage-650.png) |

## Écarts avec la maquette P2-11

- Entraînement conserve ses huit destinations et ses sous-titres réels, dont les compteurs issus de P2-17. La maquette utilisait des descriptions génériques. La grille reprend les deux colonnes sur iPad et passe à une colonne sur téléphone.
- En portrait, Entraînement conserve la navigation de l’application. La maquette montrait aussi une roue Réglages et une marque dans l’en-tête. Le titre reste seul dans cet en-tête.
- Sur Aujourd’hui, les trois panneaux de paysage s’alignent en haut à leur hauteur de contenu. L’objectif reçoit la colonne la plus large pour donner de la place à la règle et aux pastilles. Le prochain palier Rapid a un losange creux et un palier atteint, un cercle plein coché. Le libellé « Niveau interne » précède les valeurs Maia de l’en-tête.

## Aujourd’hui en paysage

Hauteur des cartes à 1180 × 820, en pixels CSS, sur les mêmes profils de test.

| Profil | Prochaine étape avant → après | Objectif en cours avant → après | Ma progression avant → après |
|---|---:|---:|---:|
| 490 Rapid | 337 → 174 | 337 → 337 | 337 → 220 |
| 650 Rapid | 337 → 174 | 337 → 337 | 337 → 262 |

L’espace entre le texte de la prochaine étape et Continuer passe de 175 à 12 px. À 490, le losange est sur 500 et aucun palier n’a de coche. À 650, le cercle coché est sur 500, le losange sur 800 et la barre indique la moitié du chemin entre ces deux paliers.

## Lisibilité et cibles

Rapports WCAG minimaux, calculés sur les couleurs rendues par Chromium et les fonds composés. Les contrôles désactivés sont exclus.

| Élément | Sombre | Clair |
|---|---:|---:|
| Titre des deux écrans | 16,24:1 | 13,51:1 |
| Entraînement, titres des tuiles | 14,26:1 | 14,67:1 |
| Entraînement, sous-titres et compteurs | 8,20:1 | 6,78:1 |
| Entraînement, pictogrammes et chevrons | 8,20:1 | 6,57:1 |
| Aujourd’hui, texte principal | 10,30:1 | 7,94:1 |
| Aujourd’hui, texte secondaire | 5,93:1 | 5,53:1 |
| Aujourd’hui, Continuer | 10,38:1 | 7,85:1 |
| Paliers Rapid, chiffres et contours des repères | 9,34:1 | 6,24:1 |
| Paliers Rapid, coche sur le cercle plein | 11,98:1 | 7,31:1 |

Les quatre captures d’Entraînement montrent les trois compteurs Révision sur deux lignes, dans une tuile de 388 × 148 px en portrait et de 463 × 123 px en paysage. Les commandes mesurées, menu compris, font au moins 46 px de large et 48 px de haut sur les quatre formats testés. La largeur défilable vaut exactement la largeur de la fenêtre sur iPad (820 et 1180 px) et sur iPhone (390 et 844 px). La dernière commande reste accessible en défilant jusqu’en bas en portrait.

## Partie

Comparaison sur la même position à thème, avec les pièces Relief, dans le build de `main` (`5d3b113`) et dans le build de la branche.

| Format | Côté du plateau avant → après | Position (x, y) avant et après |
|---|---:|---:|
| iPad portrait 820 × 1180 | 788 → 788 px | 16 ; 125,48 px |
| iPad paysage 1180 × 820 | 740 → 740 px | 32 ; 70 px |

## Commandes et limites

| Commande | Résultat local |
|---|---|
| `npm run lint` | Code 0, quatre avertissements `react-refresh/only-export-components` déjà présents |
| `npx tsc -b` | Code 0 |
| `npm test` | Code 0, 545 tests réussis dans 54 fichiers |
| `npm run build` | Code 0, 134 entrées au précache |
| `node tests/ci-critical.cjs` | Code 0, cinq parcours réussis |
| `node tests/today.cjs` | Code 0, niveau interne, huit tuiles, cibles, compteurs, paliers et hauteur des cartes |

`tests/today.cjs` est le seul script adapté. Les mesures reposent sur Chromium et Playwright. Le rendu dans Safari ou dans la PWA installée sur l’iPad du propriétaire, VoiceOver et les tailles de texte agrandies du système restent non vérifiés.
