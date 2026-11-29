# P2-10 — Ardoise dans l’application

Le propriétaire a retenu Ardoise et les pièces Relief (D-018). La palette sombre et claire et la police IBM Plex Sans s’appliquent aux dispositions actuelles. Les captures utilisent une partie à thème en cours et des données de progression fictives dans un profil de test Chromium. [Référence Ardoise](../p2-09/SYNTHESE.md#2-ardoise)

## Captures de l’application

| Écran | Sombre, 820 × 1180 | Sombre, 1180 × 820 | Clair, 820 × 1180 |
|---|---|---|---|
| Aujourd’hui | [PNG](captures/aujourdhui.png) | — | [PNG](captures/aujourdhui-clair.png) |
| Partie en cours | [PNG](captures/partie.png) | [PNG](captures/partie-paysage.png) | [PNG](captures/partie-clair.png) |
| Carte de révision | [PNG](captures/revision.png) | — | — |
| Entraînement | [PNG](captures/entrainement.png) | — | — |
| Ouvertures | [PNG](captures/ouvertures.png) | — | — |
| Progrès | [PNG](captures/progres.png) | — | — |
| Réglages | [PNG](captures/reglages.png) | — | — |

## Mesures sur le build de production local

| Plateau | `main` (`717d6b4`) | P2-10 | Position (x, y) avant et après |
|---|---:|---:|---:|
| Partie, portrait, deux thèmes | 788 × 788 px | 788 × 788 px | 16, 125,48 px |
| Partie, paysage, sombre | 740 × 740 px | 740 × 740 px | 32, 70 px |
| Révision, portrait, sombre | 788 × 788 px | 788 × 788 px | 16, 64 px |

Les rectangles des joueurs, de l’historique, des actions et de l’assistance en partie sont identiques sur les cas capturés. Les parcours de `tests/play-layout.cjs` valident aussi les commandes et les flèches dans les deux orientations ainsi que sur iPhone. `tests/coords.cjs` a contrôlé les trois jeux de pièces, les deux camps et cinq formats.

Les ratios WCAG sont calculés à partir des couleurs et fonds calculés dans le navigateur. Chaque valeur de texte est le minimum sur les éléments visibles échantillonnés dans les captures, hors contrôles désactivés. Les titres et libellés, textes secondaires et boutons principaux sont mesurés séparément. Le seuil AA retenu est 4,5:1.

| Texte | Sombre | Clair |
|---|---:|---:|
| Principal | 14,26:1 | 13,51:1 |
| Secondaire | 7,29:1 | 6,24:1 |
| Bouton principal | 10,38:1 | 7,85:1 |

| Coordonnées, sur le même plateau dans les deux thèmes | Contraste |
|---|---:|
| Case claire `#D4E1E9` | 11,28:1 |
| Case sombre `#526C81` | 5,19:1 |
| Dernier coup, départ `#96B4C1` | 6,88:1 |
| Dernier coup, arrivée `#B9DDEC` | 10,47:1 |
| Case du roi en échec `#C87F85` | 4,89:1 |

Sur le contour intérieur du dernier coup, les coordonnées atteignent 5,32:1 au départ et 6,02:1 à l’arrivée. Les six types de pièces noires Relief ont un contour noir. Le contraste de ce contour est de 3,82:1 sur la case sombre et de 15,75:1 sur la claire. La vérification visuelle en portrait et paysage confirme la lisibilité des silhouettes. Les deux teintes de la maquette sont conservées.

## Police hors ligne

La police IBM Plex Sans, sous licence SIL OFL 1.1, est intégrée dans `src/assets/fonts/`. Le build émet `assets/ibm-plex-sans-latin-wght-normal-IvpUvPa2.woff2`, 45 712 octets. Le manifeste de précache Workbox inclut déjà les WOFF2. Vérification dans Chromium.

1. Le service worker prend le contrôle et le WOFF2 est présent dans `workbox-precache-v2-http://localhost:4173/sparring-echecs/`.
2. Après coupure du réseau et désactivation du cache HTTP via CDP, la page est rechargée. La réponse WOFF2 est `200` et `fromServiceWorker() === true`.
3. Le corps utilise IBM Plex Sans. `document.fonts.check('700 18px "IBM Plex Sans"')` renvoie `true` et la police est marquée `loaded`.

Inter reste disponible pour les pastilles de notification, qui conservent leur police, leurs couleurs et leurs dimensions.

## Écarts et limites

- Relief remplace Maestro dans l’aperçu du propriétaire. Les trois jeux restent sélectionnables dans Réglages.
- La disposition, les rayons, les tailles, les ombres et l’organisation d’Aujourd’hui viennent de l’application actuelle. Le dernier coup garde ses bordures intérieures, recolorées. Le roi en échec reste compatible avec la superposition d’un indice.
- Les couleurs de coque du navigateur et de l’écran de lancement dépendent des métadonnées existantes. Les captures portent sur le contenu de l’application.
- Non vérifié sur Safari ou dans la PWA installée sur un iPad réel, à faible luminosité, ni lors de la première mise à jour de l’installation du propriétaire. Les combinaisons de toutes les aides et annotations ne sont pas couvertes par les mesures de contraste.

## Commandes de vérification locales

- `npm run lint` · code 0, 4 avertissements `react-refresh/only-export-components` dans des fichiers inchangés.
- `npx tsc -b` · code 0.
- `npm test` · 51 fichiers et 503 tests réussis.
- `npm run build` · code 0, build Vite et service worker générés (137 entrées de précache).
- `node tests/ci-critical.cjs /workspace/work/p2-10/scripts/ci-critical http://localhost:4173/sparring-echecs/` · 5 parcours et contrôle des erreurs JavaScript réussis. Chromium système via `NODE_OPTIONS`.
