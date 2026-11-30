# P2-14 — Aujourd’hui et navigation Sobre

## Captures du build de production local

Les captures sont prises dans l’application, avec Playwright et Chromium. Le profil de test utilise des parties Rapid fictives (650 au dernier relevé et +35 sur 30 jours) ou une base sans partie Rapid importée. La partie en cours utilise les pièces Relief. Les deux thèmes restent fondés sur Ardoise.

| Écran et thème | iPad portrait 820 × 1180 | iPad paysage 1180 × 820 |
|---|---|---|
| Aujourd’hui, sombre, avec Rapid | [PNG](captures/aujourdhui-portrait.png) | [PNG](captures/aujourdhui-paysage.png) |
| Aujourd’hui, sombre, sans Rapid | [PNG](captures/aujourdhui-portrait-sans-rapid.png) | [PNG](captures/aujourdhui-paysage-sans-rapid.png) |
| Aujourd’hui, clair, avec Rapid | [PNG](captures/aujourdhui-portrait-clair.png) | [PNG](captures/aujourdhui-paysage-clair.png) |
| Jouer, sombre | — | [PNG](captures/jouer-paysage.png) |
| Ouvertures, sombre | — | [PNG](captures/ouvertures-paysage.png) |
| Entraînement, sombre | — | [PNG](captures/entrainement-paysage.png) |
| Progrès, sombre | — | [PNG](captures/progres-paysage.png) |
| Partie en cours, sombre | [PNG](captures/partie-portrait.png) | [PNG](captures/partie-paysage.png) |

## Mise en œuvre et écarts avec P2-11

- Les trois cartes de tête précèdent la séance. La règle, les résultats, les pastilles et les messages de l’objectif restent fournis par le composant existant. Le repère daté des maquettes laisse place au dernier Rapid importé, à sa date, aux points restants et à l’évolution sur 30 jours fournis par P2-13.
- La pastille de niveau interne reste dans l’en-tête, distincte de la carte Rapid. Les rappels et les liens de fin de page restent disponibles. Réglages est en bas du menu latéral, ou en haut d’Aujourd’hui en portrait.
- Le rail réserve de la place à gauche en paysage. Sous 920 px de large, sa présentation compacte garde les noms accessibles et les icônes. La barre du bas conserve sa réserve en portrait pour atteindre les derniers éléments au défilement.
- Le thème du manifeste est Ardoise sombre (`#121922`). Les métadonnées HTML de barre système suivent le thème de la page, sombre `#121922` ou clair `#edf3f8`, au chargement et lors d’un changement de préférence.

## Validation

La géométrie de l’écran de partie est comparée au build de `main` (`b4a448d`), avec le même état de partie sur les deux instances locales.

| Écran de partie | Côté avant | Côté après | Position identique (x, y) |
|---|---:|---:|---:|
| Portrait 820 × 1180 | 788 px | 788 px | 16, 125,48 px |
| Paysage 1180 × 820 | 740 px | 740 px | 32, 70 px |

Validation de la carte Rapid dans `tests/today.cjs` avec les états vide, sous 500, entre deux paliers et au-dessus de 1 800. Le test vérifie aussi le rejet du Blitz, l’actualisation après écriture dans le profil de test et l’accès aux réglages d’import. `tests/appearance.cjs` vérifie les teintes de barre système quand le thème est choisi ou suit l’appareil.

### Contrastes et cibles

Rapports WCAG calculés sur les couleurs rendues par Chromium, avec composition des fonds transparents. Les valeurs sont les minima des éléments visibles échantillonnés dans Aujourd’hui et le menu. Les contrôles désactivés sont exclus.

| Rôle | Sombre | Clair |
|---|---:|---:|
| Texte principal | 10,30:1 | 7,95:1 |
| Texte secondaire | 5,93:1 | 5,53:1 |
| Action principale | 10,38:1 | 7,85:1 |
| Action secondaire | 12,68:1 | 12,12:1 |
| Libellé du menu | 8,20:1 | 6,78:1 |
| Entrée active | 7,60:1 | 6,48:1 |
| Nombre dans la pastille | 5,26:1 | 5,16:1 |

Les rectangles des commandes et liens d’Aujourd’hui et du menu respectent 44 × 44 px. Les cinq onglets tiennent en largeur sur iPad portrait et paysage ainsi que sur iPhone 390 × 844 et 844 × 390. En paysage iPad, le menu s’arrête à x = 199 px et le contenu commence à x = 226 px. En portrait, la fin du contenu passe au-dessus du menu après défilement jusqu’en bas.

### Police hors ligne et teinte système

Le build génère `source-serif-4-latin-wght-normal-DMe4EKeb.woff2` (50 936 octets). Chromium trouve la police dans le précache Workbox, la reçoit avec le code `200` du service worker après coupure du réseau et désactivation du cache HTTP via CDP, et la marque comme chargée. Les teintes `theme-color` sont vérifiées en sombre et en clair. Le fichier `manifest.webmanifest` du build contient `#121922` pour `theme_color` et `background_color`.

L’apparence sur Safari ou dans la PWA installée sur l’iPad du propriétaire, la mise à jour de son écran de lancement, VoiceOver et les plus grands réglages de taille de texte restent non vérifiés.
