# P2-09 — Trois directions artistiques pour Sparring Échecs

Les trois propositions montrent la reprise d’une séance, une partie à thème non comptée contre Maia et une carte de révision issue d’une partie. L’échiquier garde ses 788 px de large sur iPad portrait. Les commandes restent autour du plateau selon la disposition validée en P2-05. Le choix appartient au propriétaire.

[Ouvrir l’index des maquettes sombres et claires](maquettes/index.html) depuis un dossier local du dépôt. Les pièces viennent de `public/pieces/` et les polices sont fournies avec les maquettes.

## 1. Le Cabinet

Un cabinet d’étude avec un échiquier ivoire et brun. Les titres à empattements donnent une place claire au sujet de la séance, tandis que les commandes utilisent la même typographie simple sur les trois écrans. La séance se lit de haut en bas, jusqu’à l’objectif du moment.

| | Sombre | Clair |
|---|---|---|
| Fond / carte / surface active | `#171512` / `#231E18` / `#302820` | `#F6F0E5` / `#FFFAF0` / `#EEE3D3` |
| Texte / texte secondaire | `#FAF0DE` / `#C4B29B` | `#2C2118` / `#655546` |
| Action principale / texte du bouton | `#F0CC88` / `#21170F` | `#674520` / `#FFF8ED` |

**Échiquier.** Ivoire `#E4D8BB` et noyer `#856846`. Pièces Mérida, dont les silhouettes et les contours restent simples. Les deux thèmes gardent le même plateau.

**Typographie.** Source Serif 4 pour les titres, Inter pour les textes, chiffres et commandes. Les deux familles sont sous licence SIL Open Font License 1.1. Inter est déjà intégré à l’application.

**Composants.** Filets fins entre les étapes, une carte bordée d’ambre pour la reprise, un bouton plein pour l’action principale et des boutons secondaires bordés. L’onglet actif est marqué par un trait et un libellé coloré. « Juste » associe une coche au vert sourd, « À retravailler » un retour circulaire à l’ocre, « Nouvelle » un signe plus au mauve. Les libellés accompagnent les icônes dans les états de révision.

**Avantages.** La séance forme une suite facile à reprendre. Les tons chauds relient l’accueil à l’échiquier sans attirer l’attention sur les commandes pendant la partie.

**Risques.** Les titres à empattements peuvent prendre une ligne de plus avec une grande taille de texte. La palette brune demande une différence nette entre la case de départ du dernier coup et les cases ordinaires.

**Coût moyen.** Styles communs et typographie, liste de séance de `Home.tsx`, `GoalCard`, `TabBar`, `Board`, `Play`, `MoveNav` et carte de `ReviseMistake`. La disposition linéaire d’Aujourd’hui reste proche de l’existant.

[Aujourd’hui](captures/cabinet-aujourdhui.png) · [Partie portrait](captures/cabinet-partie-portrait.png) · [Partie paysage](captures/cabinet-partie-paysage.png) · [Révision](captures/cabinet-revision.png)

## 2. Ardoise

Un espace de travail bleu minéral, aux contours francs. L’étape suivante et l’objectif se lisent côte à côte au-dessus d’un plan de séance aligné. Les rangées et les icônes donnent des repères stables quand l’attention passe du plateau aux commandes.

| | Sombre | Clair |
|---|---|---|
| Fond / carte / surface active | `#121922` / `#1A2531` / `#202E3E` | `#EDF3F8` / `#F9FCFF` / `#DCE8F1` |
| Texte / texte secondaire | `#F0F6FC` / `#AFBED0` | `#182833` / `#465C6C` |
| Action principale / texte du bouton | `#A2DEEF` / `#142735` | `#225568` / `#F2FCFF` |

**Échiquier.** Gris bleuté `#D4E1E9` et ardoise `#526C81`, dans les deux thèmes. Pièces Maestro aux contours marqués.

**Typographie.** IBM Plex Sans pour tout l’écran, sous SIL Open Font License 1.1. Les tailles et graisses différencient les titres, les coups et les commandes.

**Composants.** Cartes rectangulaires à petits rayons, plan en rangées, boutons carrés aux coins adoucis. L’onglet actif occupe un rectangle encadré. La coche verte, le retour circulaire ocre et le signe plus bleu sont associés aux libellés « Juste », « À retravailler » et « Nouvelle ».

**Avantages.** Les commandes se repèrent vite et les caractères restent homogènes. La proximité entre l’étape et l’objectif éclaire l’utilité de la séance du jour.

**Risques.** La grille peut paraître plus austère. Les pièces noires Maestro sur les cases sombres méritent un essai sur iPad à faible luminosité. La licence de Maestro réserve son usage au non-commercial.

**Coût petit.** Reprise des bordures, couleurs et boutons existants, ajout d’une seule famille et grille simple dans `Home.tsx`. Composants concernés aussi dans `GoalCard`, `TabBar`, `Board`, `Play`, `MoveNav` et `ReviseMistake`.

[Aujourd’hui](captures/ardoise-aujourdhui.png) · [Partie portrait](captures/ardoise-partie-portrait.png) · [Partie paysage](captures/ardoise-partie-paysage.png) · [Révision](captures/ardoise-revision.png)

## 3. L’Atelier

Un atelier calme aux surfaces prune et lilas. Une grande carte centrée invite à reprendre la séance, puis le plan et l’objectif se partagent l’espace. Les pièces Relief gardent le volume familier du plateau actuel.

| | Sombre | Clair |
|---|---|---|
| Fond / carte / surface active | `#201923` / `#2D2432` / `#392E40` | `#F6EEF6` / `#FFF8FF` / `#EBDFEF` |
| Texte / texte secondaire | `#F9F1F8` / `#D0BCD3` | `#321E37` / `#664F6E` |
| Action principale / texte du bouton | `#E0B9E9` / `#281A31` | `#683D75` / `#FFF6FF` |

**Échiquier.** Lilas pâle `#E2D8E3` et prune grisée `#766488`, identiques dans les deux thèmes. Pièces Relief.

**Typographie.** Manrope pour tout l’écran, sous SIL Open Font License 1.1. Les titres utilisent les graisses fortes, les indications restent à gauche à côté des commandes concernées.

**Composants.** Un rayon plus large sur les cartes, des boutons arrondis et un onglet actif plein. La barre basse est légèrement rentrée. Le vert et la coche marquent « Juste », l’ocre et la flèche circulaire « À retravailler », le lilas et le signe plus « Nouvelle ».

**Avantages.** La reprise est le premier geste évident à l’ouverture. Le vocabulaire des formes se prolonge de l’accueil à la carte de révision, avec le jeu de pièces Relief comme repère familier.

**Risques.** À forte densité ou avec le texte agrandi, les rayons et les marges de la barre basse peuvent encombrer les libellés. Trop de boutons pleins affaibliraient la distinction entre l’action principale et les autres.

**Coût grand.** Grille de `Home.tsx`, carte de `GoalCard`, barre de `TabBar` à vérifier avec les marges système et adaptation des boutons de `Play`, `MoveNav` et `ReviseMistake`. `Board` reçoit les couleurs et garde les dimensions.

[Aujourd’hui](captures/atelier-aujourdhui.png) · [Partie portrait](captures/atelier-partie-portrait.png) · [Partie paysage](captures/atelier-partie-paysage.png) · [Révision](captures/atelier-revision.png)

## Mesures

Rapports WCAG calculés à partir des couleurs effectivement appliquées par Chromium, sur les quatre vues de chaque direction et dans les deux thèmes. Chaque cellule donne le minimum pour le rôle concerné, au repos. Les couleurs mesurées sont opaques. Le seuil adopté pour le texte est 4,5:1, y compris pour le texte secondaire et les grands titres.

| Direction | Thème | Texte principal | Texte secondaire | Bouton principal | Bouton secondaire | Abandonner | Onglet actif |
|---|---|---:|---:|---:|---:|---:|---:|
| Le Cabinet | Sombre | 8,84 | 7,03 | 11,47 | 14,63 | 10,03 | 10,78 |
| Le Cabinet | Clair | 6,29 | 5,63 | 8,13 | 15,09 | 7,93 | 8,24 |
| Ardoise | Sombre | 9,34 | 7,29 | 10,38 | 14,26 | 10,03 | 9,35 |
| Ardoise | Clair | 6,24 | 5,60 | 7,85 | 14,67 | 7,93 | 6,57 |
| L’Atelier | Sombre | 9,65 | 7,21 | 9,58 | 13,45 | 10,03 | 9,58 |
| L’Atelier | Clair | 6,35 | 5,62 | 7,91 | 14,62 | 7,93 | 7,91 |

Le minimum des bordures de contrôle sur les trois surfaces est de 3,46:1. Le minimum du contour de focus est de 6,50:1. Les libellés d’état atteignent au minimum 7,65:1 pour « Juste », 6,70:1 pour « À retravailler » et 7,37:1 pour « Nouvelle ». « Juste » est représenté par les coches des étapes terminées et défini pour les retours de réponse.

| Coordonnées à 12 px, deux thèmes | Case claire | Case sombre | Dernier coup, départ | Dernier coup, arrivée | Case en échec |
|---|---:|---:|---:|---:|---:|
| Le Cabinet | 12,11 | 4,89 | 6,39 | 8,90 | 5,44 |
| Ardoise | 11,28 | 5,19 | 6,88 | 10,47 | 4,89 |
| L’Atelier | 12,17 | 4,94 | 7,31 | 9,38 | 6,41 |

| Commun aux trois directions | Plateau | Case | Rectangle d’une pièce | Plus petite cible active |
|---|---:|---:|---:|---:|
| Aujourd’hui, portrait 820 × 1180 | — | — | — | ≥ 44 × 44 px |
| Partie et Révision, portrait 820 × 1180 | 788 × 788 px (96,1 % de la largeur) | 98,5 px | 90,5 px | 44 × 44 px en Partie, ≥ 44 × 44 px en Révision |
| Partie, paysage 1180 × 820 | 740 × 740 px (90,2 % de la hauteur) | 92,5 px | 84,5 px | 44 × 44 px |

En portrait, l’échiquier de la partie commence à y = 125 px. Le trait, les coups et leurs quatre flèches, l’assistance et les actions de jeu sont visibles à l’arrivée. Les coups précédents peuvent défiler sur la rangée de 44 px de haut, avec le coup actif au centre. En paysage, le plateau est seul à gauche et la liste de coups à droite mesure 397 px de haut environ.

## Sources, périmètre des maquettes et limites

- Captures PNG du thème sombre produites avec Playwright et Chromium à 1 px par pixel CSS. Les 12 dimensions sont exactes. Les mêmes quatre vues ont été mesurées en clair, accessible depuis l’index HTML. Les polices sont lues depuis les fichiers WOFF2 locaux, avec leurs licences d’origine dans [`maquettes/polices/`](maquettes/polices/).
- Les silhouettes sont celles du dépôt. Mérida est crédité à Armando Hernandez Marroquin et Relief dérive du travail de Colin M. L. Burnett, sous GNU GPL v2 ou ultérieure. Maestro est crédité à sadsnake1, sous CC BY-NC-SA 4.0. [Licences des pièces](../../../public/pieces/LICENCES.txt)
- Les positions, la séance et les éléments de progression sont des exemples fictifs. Les Elo à l’écran illustrent les valeurs internes de la partie contre Maia. « 2 nouvelles » représente les places dédiées de P2-08 dans cet exemple.
- Les commandes de jeu sont statiques. Non vérifié sur iPad réel, dans Safari ou la PWA installée, avec VoiceOver, avec le texte agrandi et à faible luminosité. Les captures couvrent un état de partie et un état de révision. Les confirmations, le résultat de l’assistance, les contenus longs et la palette claire sur appareil restent à vérifier si une direction est retenue. Les mesures de contraste portent sur les rôles échantillonnés, les repères et leurs fonds, pas sur une certification d’accessibilité du produit.
- Conserver comme référence les dimensions validées et la disposition de partie, puis mesurer le rendu de l’échiquier avec le jeu de pièces choisi. [Audit UX](../UX-AUDIT.md) · [P2-04](../p2-04/) · [P2-05](../p2-05/)

## Comparaison et recommandation

| Direction | Repère principal | Échiquier | Risque à vérifier sur iPad | Coût |
|---|---|---|---|---|
| Le Cabinet | Séance à lire de haut en bas, reprise facile à retrouver | Ivoire et noyer, Mérida | Lisibilité des titres agrandis et repérage du dernier coup | Moyen |
| Ardoise | Rangées alignées et commandes faciles à balayer du regard | Bleu minéral, Maestro | Pièces noires à faible luminosité | Petit |
| L’Atelier | Grande carte de reprise et navigation basse rentrée | Lilas et prune, Relief | Place des libellés dans la navigation lorsque le texte grandit | Grand |

**Recommandation.** Choisir Le Cabinet. L’ordre vertical d’Aujourd’hui rend la reprise de séance immédiate, la distinction entre titres et commandes tient avec deux polices libres et l’échiquier ivoire et noyer conserve des silhouettes franches. C’est la proposition qui donne le plus de présence à l’idée d’académie personnelle avec le moins de changements de disposition.
