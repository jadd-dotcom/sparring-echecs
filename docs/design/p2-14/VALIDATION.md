# P2-14 — Aujourd’hui et navigation Sobre

## Captures du build de production local

Les captures sont prises dans l’application, avec Playwright et Chromium. Les profils de test utilisent des parties Rapid fictives (650 au dernier relevé et +35 sur 30 jours, ou un relevé unique à 490) ou une base sans partie Rapid importée. La partie en cours utilise les pièces Relief. Les deux thèmes restent fondés sur Ardoise.

| Écran et thème | iPad portrait 820 × 1180 | iPad paysage 1180 × 820 |
|---|---|---|
| Aujourd’hui, sombre, avec Rapid | [PNG](captures/aujourdhui-portrait.png) | [PNG](captures/aujourdhui-paysage.png) |
| Aujourd’hui, sombre, 490 Rapid | [PNG](captures/aujourdhui-portrait-rapid-490.png) | [PNG](captures/aujourdhui-paysage-rapid-490.png) |
| Aujourd’hui, sombre, sans Rapid | [PNG](captures/aujourdhui-portrait-sans-rapid.png) | [PNG](captures/aujourdhui-paysage-sans-rapid.png) |
| Aujourd’hui, clair, avec Rapid | [PNG](captures/aujourdhui-portrait-clair.png) | [PNG](captures/aujourdhui-paysage-clair.png) |
| Jouer, sombre | — | [PNG](captures/jouer-paysage.png) |
| Ouvertures, sombre | — | [PNG](captures/ouvertures-paysage.png) |
| Entraînement, sombre | — | [PNG](captures/entrainement-paysage.png) |
| Progrès, sombre | — | [PNG](captures/progres-paysage.png) |
| Partie en cours, sombre | [PNG](captures/partie-portrait.png) | [PNG](captures/partie-paysage.png) |

À 490 Rapid, la carte affiche « Encore 10 points avant 500. » et le prochain palier, sans barre. Le profil n’a qu’un relevé, daté du 29 novembre 2026. L’évolution sur 30 jours est donc absente de ces deux captures.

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

## Complément de validation de la PR #56

Les deux scripts Playwright comparés et leurs fixtures sont identiques entre `main` (`b4a448d`) et la branche testée (`53ad9a7`). Les deux builds de production sont servis sur deux ports locaux. Chaque lancement utilise un nouveau contexte Chromium, sur iPad paysage émulé, et un répertoire de sortie distinct. Les tests emploient des données Chess.com enregistrées. Le comparateur alterne les versions et peut exécuter plusieurs scénarios en parallèle sur la même machine.

Les commandes sont `node tests/report.cjs <sortie> <url> <sortie>/exemple.md` et `node tests/chesscom.cjs <sortie> <url>`, avec les URL `http://localhost:4314/sparring-echecs/` (`main`) et `http://localhost:4315/sparring-echecs/` (P2-14). Le chargement préalable de Playwright sélectionne Chromium 156, installé sur la machine.

### `tests/report.cjs`

| Essai | `main` | P2-14 |
|---|---|---|
| 1 | Réussi (409,1 s) | Réussi (304,3 s) |
| 2 | Réussi (439,8 s) | Réussi (302,1 s) |
| 3 | Réussi (279,1 s) | Réussi (188,4 s) |

Les six essais complets sortent avec le code 0. Le contrôle ciblé qui suit reproduit sur les deux builds la condition de l’échec observé lors de la première validation.

```text
Error: ÉCHEC: « ce que je pensais » (réponse + texte) présent dans le rapport
```

Le test commente la première erreur ou gaffe de chaque partie. L’export affiche « Ce que je pensais : » dans les dix coups classés par perte de probabilité de gain et « Je pensais : » dans le PGN annoté. L’assertion à `tests/report.cjs:143` exige la première formulation. Une même partie de contrôle, avec onze erreurs et un commentaire posé sur la première, a donc rendu l’assertion fausse sur les deux builds. Le commentaire figurait bien dans le PGN. Le scénario est possible sur `main` avant P2-14.

### `tests/chesscom.cjs`

| Essai | `main` | P2-14 |
|---|---|---|
| 1 | Réussi (185,7 s) | Code 1, délai d’import (71,8 s) |
| 2 | Réussi (185,5 s) | Code 1, délai d’import (77,9 s) |
| 3 | Code 1, délai d’import (73,7 s) | Code 1, délai d’import (75,8 s) |

Les quatre échecs ont le même message, à `tests/chesscom.cjs:55:66`.

```text
locator.waitFor: Timeout 60000ms exceeded.
Call log:
  - waiting for getByTestId('cc-msg').filter({ hasText: /importées/ }) to be visible
```

Le délai est reproductible sur `main`. Les trois répétitions montrent une fréquence différente, sans établir que P2-14 a un effet sur cette fréquence. Une observation ciblée sur `main`, lors de la première validation, avait déjà montré 57 parties enregistrées à l’expiration du délai, après la lecture des archives et du fichier d’octobre. La cause précise du délai reste à établir.
