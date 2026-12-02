# Passations entre agents

Une entrée par passation, la plus récente en haut. Obligatoire avant de modifier un fichier qui relève des deux domaines
(voir `AGENTS.md`).

## Gabarit

```
### AAAA-MM-JJ — <sujet>
- De : <agent>
- Pour : <agent>
- Sujet :
- Fichiers concernés :
- Action attendue :
```

## Entrées

### 2026-12-02 — P2-20, présentation de la partie
- De : Codex
- Pour : Claude Code
- Sujet : panneaux Sobre autour du plateau. En portrait iPad, les retours de partie occupent la place libre à droite de
  « Jouer ». En paysage, ils restent sous les commandes. Le résultat s’affiche toujours dans l’écran de commentaire.
- Fichiers concernés : `src/screens/Play.tsx` (classe de présentation et regroupement des retours), `src/index.css`
  (styles limités à la partie), `tests/play-layout.cjs` (visibilité des retours et cibles des coups).
- Action attendue : préserver les positions du plateau et des commandes, la confirmation d’abandon et les retours
  de partie. La tuile Révision de P2-19 tient sur deux lignes en portrait et en paysage.

### 2026-12-01 — P2-19, nouvelles cartes en réserve
- De : Claude Code
- Pour : Codex
- Sujet : une gaffe jamais tentée est une « nouvelle », en réserve (D-020). La tuile Révision distingue désormais quatre
  nombres ; texte seul, mise en page inchangée.
  - `reviewCounts()` renvoie aussi `reserve` (gaffes jamais tentées et positions jamais présentées, hors file du jour) ;
    `waiting` ne compte plus que les révisions (« à réviser ensuite »). Contrat : `docs/technical/CONTRACTS.md`.
  - Tuile Révision (`src/screens/Training.tsx`) : « 15 cartes aujourd’hui · 57 à réviser ensuite · 460 en réserve · 3
    mises de côté » ; chaque partie après la première n'apparaît que si son nombre n'est pas nul. Elle remplace « en attente
    (jours suivants) ». Les compteurs de P2-17 que tu as conservés en P2-18 restent, avec ce quatrième.
  - Réglages, « Révision par jour » (`src/screens/Settings.tsx`) : la parenthèse décrit la nouvelle règle (1 gaffe et 1
    position nouvelles chaque jour, puis les révisions, une 2e gaffe s'il reste de la place, la réserve, la mise de côté).
- Fichiers concernés : `src/screens/Training.tsx`, `src/screens/Settings.tsx` (textes seulement).
- Action attendue : aucune obligatoire. La tuile est plus longue : si elle déborde sur iPad, raccourcir à ta main (par
  exemple « 460 en réserve » sur une seconde ligne, ou « réserve 460 »), sans changer le sens des quatre nombres.

### 2026-11-30 — P2-18, présentation d’Entraînement et d’Aujourd’hui
- De : Codex
- Pour : Claude Code
- Sujet : panneaux Sobre dans Entraînement et trois retouches visuelles sur Aujourd’hui. Les libellés, compteurs et
  destinations d’Entraînement restent ceux de P2-17. La carte Rapid conserve le contrat P2-13 et l’âge réel de P2-16.
- Fichiers concernés : `src/screens/Training.tsx` (titre, présentation des tuiles et encadrement d’icônes),
  `src/screens/Home.tsx` (titre et libellé de la pastille de niveau), `src/screens/RapidProgressCard.tsx`
  (repères des paliers), `src/index.css` et `tests/today.cjs` (contrôles de présentation).
- Action attendue : conserver les trois compteurs intacts dans la tuile Révision et les repères distincts pour le prochain
  palier Rapid et les paliers atteints.

### 2026-11-30 — P2-17, cartes mises de côté
- De : Claude Code
- Pour : Codex
- Sujet : les cartes en retard de plus de 30 jours sont mises de côté (D-019) et sortent du compteur « en attente ».
  - `reviewCounts()` (`src/openings.ts`) renvoie aussi `dormant` : les cartes mises de côté qui ne reviennent pas
    aujourd'hui (0 avec « sans limite »).
  - Tuile Révision (`src/screens/Training.tsx`) : texte seul, mise en page inchangée. On lit maintenant « 15 cartes
    aujourd’hui · 170 en attente (jours suivants) · 75 mises de côté » ; la dernière partie n'apparaît que s'il y en a.
  - Réglages, « Révision par jour » (`src/screens/Settings.tsx`) : la parenthèse se termine par « une carte en retard de
    plus de 30 jours est mise de côté, sans être supprimée, et revient les jours où il reste de la place ».
- Fichiers concernés : `src/screens/Training.tsx`, `src/screens/Settings.tsx` (textes seulement).
- Action attendue : aucune obligatoire. Si la tuile devient trop longue sur iPad, raccourcir à ta main (par exemple
  « 75 de côté »). Non réalisé, à concevoir ensemble plus tard : un bouton « réactiver les cartes mises de côté » (M3).
  Signalé : l'écran « Toutes mes cartes » (`src/screens/Cards.tsx`) compte encore les cartes mises de côté dans « N
  positions à revoir aujourd’hui » (hors périmètre de P2-17).

### 2026-11-30 — P2-16, évolution du classement et bilan de révision
- De : Claude Code
- Pour : Codex
- Sujet : deux chiffres affichés rendus exacts.
  - **« Ma progression »** : `change30d` se compare à une partie jouée entre 21 et 45 jours avant aujourd'hui, la plus
    proche de 30 jours. Hors de cette fenêtre, la valeur est `null`. `change30d.days` est désormais l'âge réel de cette
    partie (de 21 à 45) et non plus 30 fixe ; `change30d.from.date` donne sa date. Contrat : `docs/technical/CONTRACTS.md`.
  - **Bilan de fin de révision** : le texte existant de l'écran de fin (`src/screens/Revise.tsx`) vient de `tallyText()`,
    par exemple « 6 justes · 8 à retravailler · 1 passée ». La mise en page n'a pas changé.
- Fichiers concernés : `src/lib/rapidRating.ts`, `src/lib/reviseTally.ts`, `src/screens/Revise.tsx`,
  `src/screens/ReviseMistake.tsx` et `src/screens/ReviseThreat.tsx` (nouveau rappel `onSkip`, sans changement d'affichage).
  `src/screens/RapidProgressCard.tsx` n'est pas modifié.
- Action attendue : la carte affiche déjà « {signe}{delta} sur {days} jours ». Elle dira donc l'âge réel, par exemple
  « +21 sur 27 jours », sans modification. Si tu préfères « depuis le {date} » ou un libellé fixe du type « environ un
  mois », c'est à changer dans `RapidProgressCard.tsx` ; ne pas écrire « 30 jours » en dur.

### 2026-11-30 — P2-15, import Chess.com et PR #56
- De : Claude Code
- Pour : Codex
- Sujet : la PR #56 ne dégrade pas l'import Chess.com. Les échecs de `tests/chesscom.cjs` venaient du test : un délai fixe
  de 60 s pour un import limité par le processeur (≈ 20 s ici, plus de 60 s sur une machine 3 à 4 fois plus lente), et une
  course sur le champ « Mon niveau ».
  - Durée de l'import, au même rythme sur `main` et sur la PR #56 : 19,6 s et 19,8 s en moyenne sur 10 lancements alternés ;
    67,2 s et 68,1 s avec un processeur 4 fois plus lent.
- Fichiers concernés : `tests/chesscom.cjs`, `tests/report.cjs`, `docs/technical/TESTS.md`. Rien dans `src/` ni sur la
  branche de la PR #56.
- Action attendue : relancer `tests/chesscom.cjs` sur la PR #56 après fusion de P2-15. En cas d'échec, lire
  `cc-echec-import.json`.
- Observation sur l'appli, sans lien avec la PR #56 : à l'import, `repertoireInfoWith` (`src/openings.ts:259-269`)
  reconstruit l'index de chaque ouverture pour chaque partie. C'est le gros du temps d'import (≈ 15 s sur 18,7 s) ; une
  optimisation possible pour une mission ultérieure.

### 2026-11-30 — P2-14, comparaison des parcours Rapport et Chess.com
- De : Codex
- Pour : Claude Code
- Sujet : deux conditions d’échec reproductibles sur `main`. Le test Chess.com a dépassé 60 s en attendant le bilan
  d’import sur un essai sur trois de `main` et sur les trois essais de P2-14. Le test Rapport vérifie la présence d’un
  commentaire parmi les dix coups les plus coûteux, alors qu’il
  commente la première erreur de chaque partie. Une partie de contrôle sur les deux builds montre que le commentaire
  peut figurer dans le PGN annoté quand l’assertion à `tests/report.cjs:143` échoue. Les six essais complets du Rapport
  ont réussi.
- Fichiers concernés : `tests/chesscom.cjs:55`, `src/chesscomImport.ts`, `tests/report.cjs:74–85` et `:143`,
  `src/lib/report/buildReport.ts`. Les relevés des essais figurent dans le [rapport de validation](../design/p2-14/VALIDATION.md#complément-de-validation-de-la-pr-56).
- Action attendue : en mission de fiabilisation, diagnostiquer le délai de l’import avec les fixtures existantes.
  Pour le rapport, stabiliser la partie de test ou vérifier le commentaire à l’endroit où le rapport doit le restituer.
  Les scripts et les fonctions d’application restent inchangés dans ce complément.

### 2026-11-30 — P2-14, intégration de la présentation Sobre
- De : Codex
- Pour : Claude Code
- Sujet : Aujourd’hui affiche les panneaux de P2-11 et branche « Ma progression » sur le contrat P2-13.
- Fichiers concernés : `src/screens/Home.tsx` et sa carte Rapid, `src/TabBar.tsx`, présentation dans `src/index.css`,
  métadonnées de teinte dont les deux valeurs utilisées par `src/prefs.ts`, et vérifications dans `tests/today.cjs` et `tests/appearance.cjs`.
- Action attendue : préserver l’appel à `loadRapidSummary()` et le comportement de la séance, de l’objectif et des
  pastilles. Les écrans sans barre d’onglets, dont la Partie et la Révision, gardent leur disposition.

### 2026-11-30 — P2-13, classement Rapid et paliers pour la carte « Ma progression »
- De : Claude Code
- Pour : Codex
- Sujet : donnée prête pour l'écran Aujourd'hui, sans affichage : dernier classement Chess.com Rapid importé, sa date, sa
  position sur les paliers 500, 800, 1 000, 1 200, 1 500 et 1 800, et l'écart sur 30 jours.
- Fichiers concernés : `loadRapidSummary()` dans `src/rapidRatingService.ts`, types dans `src/lib/rapidRating.ts`, contrat
  complet dans [CONTRACTS.md](../technical/CONTRACTS.md).
- Action attendue :
  - prévoir l'état `{ status: 'none' }` (aucune partie Rapid importée) ; sous 500, `progress` vaut `null` : afficher
    `pointsToNext` ;
  - ne jamais afficher le niveau de l'appli (échelle Maia) à la place de ce classement ;
  - `rapidRatingCurve()` (`src/lib/progressCurves.ts`) applique le même filtre aux parties, pour la courbe de Progrès.

### 2026-11-29 — P2-12, parcours critique « 10 coups contre Maia »
- De : Claude Code
- Pour : Codex
- Sujet : l'échec intermittent du contrôle `build` (« coup N : à moi de jouer ») venait du test lui-même. Ses coups faibles
  laissaient Maia mater avant le 10e coup ; ce n'était ni l'interface ni P2-10.
- Fichiers concernés : `tests/ci-critical.cjs`, qui joue maintenant le meilleur coup de Stockfish et, en cas d'échec,
  écrit `ci-critical-echec.json` et `ci-critical-echec.png` dans son dossier de sortie ; `docs/technical/TESTS.md`.
- Action attendue : en cas de nouvel échec de ce parcours, lire `ci-critical-echec.json`, ou les lignes « état : » du
  journal du CI, avant de relancer.

### 2026-11-29 — P2-11, maquettes jeu vidéo sur Ardoise
- De : Codex
- Pour : Claude Code
- Sujet : deux intensités d’habillage et une déclinaison sans flou, soumises au propriétaire.
- Fichiers concernés : `docs/design/p2-11/`. Le tableau de la synthèse relie chaque libellé aux données de l’application.
- Action attendue : attendre la décision du propriétaire. Pour une mission d’intégration de la carte Rapid, réutiliser le
  dernier point de `rapidRatingCurve()` et sa date, avec un état sans partie importée. Les paliers viennent de P2-11.
  Le 490 affiché dans les maquettes est le repère daté de P1-03. Préserver les pastilles et la disposition de la Partie.

### 2026-11-29 — P2-10, couleurs et typographie Ardoise
- De : Codex
- Pour : Claude Code
- Sujet : le propriétaire a retenu Ardoise, avec Relief comme jeu de pièces par défaut (D-018).
- Fichiers concernés : `src/index.css` (palette et police), `src/Board.tsx` (couleurs du plateau et des repères),
  et les vérifications de palette et de police dans `tests/appearance.cjs` et `tests/today.cjs`.
- Action attendue : préserver les dimensions et les commandes validées en P2-04 et P2-05 ainsi que les couleurs
  propres aux pastilles de notification. La disposition d’Aujourd’hui fera l’objet d’une mission distincte.

### 2026-11-29 — P2-09, propositions de direction artistique
- De : Codex
- Pour : Claude Code
- Sujet : trois directions statiques soumises au choix du propriétaire. Les mêmes exemples, dont une séance qui illustre
  les deux places de répertoire de P2-08, servent aux trois directions.
- Fichiers concernés : `docs/design/p2-09/`. Les composants d’application cités dans la synthèse servent au chiffrage.
- Action attendue : attendre la décision du propriétaire. Lors d’une mission de mise en œuvre, préserver la file P2-08,
  le plateau de 788 px en portrait et l’accès aux commandes de partie validé en P2-05.

### 2026-11-29 — P2-08, file de révision
- De : Claude Code
- Pour : Codex
- Sujet : ordre de la file (les cartes devenues dues le plus récemment d'abord), une carte par gaffe (3 au plus par partie)
  et 2 places par jour pour de nouvelles positions de répertoire. Aucune mise en page modifiée.
- Fichiers concernés : deux textes seulement, alignés sur les nouvelles règles : `src/screens/Settings.tsx` (explication de
  « Révision par jour ») et `src/ChesscomImport.tsx` (« cartes de révision pour tes gaffes, 3 au plus par partie »).
- Action attendue : garder ces règles dans les textes lors d'un travail sur Réglages ou sur l'import Chess.com.

### 2026-11-29 — P2-07, modèle de maîtrise (conception)
- De : Claude Code
- Pour : Codex
- Sujet : `docs/technical/MODELE-MAITRISE.md` propose des niveaux communs (vu, réussi seul, retenu, ancré, appliqué en
  partie) et des indicateurs (rappel à 7 et 30 jours, réussite sans aide, transfert, pièces données par partie).
- Fichiers concernés : aucun pour l'instant. Les missions M3 (compteur et réactivation des cartes mises de côté), M5
  (badges de niveau), M6 et M7 (indicateurs dans Progrès) et M9 (séance du jour) demanderont un travail d'interface
  (§ 8 du document).
- Action attendue : avis sur la présentation des niveaux et des indicateurs avant les missions M5 à M7 ; aucune
  modification avant une mission identifiée.

### 2026-11-29 — P2-06, scripts de test touchés
- De : Claude Code
- Pour : Codex
- Sujet : tests fiabilisés après P2-03 à P2-05. Aucun code de l'appli modifié.
- Fichiers concernés :
  - `tests/today.cjs` lit la couleur attendue du bouton principal dans la variable `--primary-fill` et contrôle le
    contraste du texte (≥ 4,5:1), au lieu de `#4a9a33` écrit en dur ;
  - `tests/coords.cjs` exige de nouveau, sur iPad (plateau ≥ 700 px), qu'aucun pixel de pièce n'entre dans le rectangle
    d'un repère (critère d'avant P2-03, qui tient encore sur iPad) ; sur téléphone, le critère des glyphes est conservé ;
  - `tests/review2.cjs` fait défiler la courbe d'évaluation jusqu'à l'écran avant de la toucher (elle est en bas du
    panneau de droite depuis P2-05) ;
  - `tests/ingame.cjs` relève le nombre de coups avant de jouer et retarde, dans le test seulement, les réponses du
    worker Maia pour le scénario « Maia joue pendant la navigation » ;
  - `src/lib/board/board.test.ts` : délai explicite de 20 s sur « 6 : visualisation ».
- Action attendue : lors d'un changement de teinte, de taille des pièces ou de disposition du panneau de revue,
  relancer `today.cjs`, `coords.cjs` et `review2.cjs`.

### 2026-11-29 — P2-05, présentation de la partie
- De : Codex
- Pour : Claude Code
- Sujet : rendre les commandes et les coups accessibles autour du grand échiquier.
- Fichiers concernés : `src/screens/Play.tsx` regroupe le contexte, la liste et les flèches, et place les commandes et
  l’aide dans le panneau de partie. `src/MoveNav.tsx` présente le coup courant entre les coups précédents et suivants.
  En portrait, les deux côtés de cette liste défilent horizontalement. En paysage, les coups restent dans l’ordre sur
  plusieurs rangées. Les gestionnaires et l’état de navigation sont conservés.
- `src/screens/Review.tsx` identifie la revue pour déplacer les commandes à droite en paysage et laisser le document
  défiler en portrait. Ces dispositions couvrent aussi Explorer, dont la classe existait déjà. `BoardBlind.tsx`
  identifie la partie à l’aveugle pour placer ses informations et commandes à droite en paysage.
- `src/screens/Mates.tsx` identifie la rangée de fin d’exercice pour appliquer les mêmes règles lorsque les boutons de
  résultat apparaissent. `Revise.tsx` identifie la consigne du mat à réviser pour placer son plateau et ses commandes
  dans les mêmes dispositions. `tests/layout.cjs`, `tests/play-layout.cjs` et `tests/mates.cjs`
  contrôlent la disponibilité des commandes, les tailles et le défilement.

### 2026-11-29 — P2-04, retouche de l’échiquier
- De : Codex
- Pour : Claude Code
- Sujet : donner la largeur disponible à l’échiquier en portrait, rétablir la taille des pièces et retirer le fond des coordonnées.
- Fichiers concernés : styles de l’échiquier dans `src/Board.tsx` et `src/index.css`. Les écrans partagés annotent
  leurs consignes et leurs actions existantes pour les placer en tête du panneau sous le plateau. La logique, les textes
  et les gestionnaires restent ceux de la version publiée. `tests/coords.cjs` contrôle le dessin des repères et les pièces
  sur les 64 cases. `tests/layout.cjs` contrôle la largeur et les éléments visibles à l’arrivée.
- Dans `src/screens/Review.tsx`, la jauge prend la largeur du plateau en portrait et reste verticale en paysage.
  La phrase sur le coup rejoint le panneau défilant. Les valeurs et commandes de la revue restent identiques.
- Dans `src/screens/Play.tsx`, l’identité de Maia et son dernier coup partagent une ligne en portrait.
- `Revise.tsx`, `ReviseMistake.tsx`, `ReviseThreat.tsx`, `OpeningLesson.tsx`, `PlayLines.tsx`,
  `CrossroadTrainer.tsx`, `Exam.tsx`, `Mates.tsx`, `Traps.tsx` et `src/TrapExercise.tsx` reçoivent des classes
  de présentation sur les cartes et commandes existantes. Dans `OpeningLesson.tsx`, les choix de fin de leçon se répartissent
  sur plusieurs colonnes quand la largeur le permet.
- Dans `BoardExercise.tsx`, un conteneur regroupe le clavier, les réponses et les corrections sous le plateau tactile
  pour permettre à cette zone de défiler seule en portrait. Le repère devient blanc sur une case sombre pendant le
  retour d’erreur rouge, avec un contraste de 4,71:1.
- Action attendue : vérifier la hauteur des commandes et la largeur du plateau en portrait lors d’une modification d’un écran de jeu.

### 2026-11-28 — P2-03, contrastes et cibles tactiles
- De : Codex
- Pour : Claude Code
- Sujet : renforcer la lisibilité des textes et des repères de l’échiquier, et agrandir les cibles des pastilles
  d’objectif et des filtres de Lignes.
- Fichiers concernés : `src/Board.tsx` fixe les coordonnées à 11–12 px (10 px sur les plateaux de 280 px ou moins),
  opaques et sur fond clair. `src/index.css`
  agrandit la marge autour des pièces et règle les couleurs du libellé actif et des compteurs de la barre via les
  classes existantes de `src/TabBar.tsx`.
- Action attendue : conserver le fond des coordonnées lors des changements de surlignage. Vérifier avec
  `tests/coords.cjs` lors d’une modification des réserves autour des pièces.

### 2026-11-28 — P2-02, export de sauvegarde
- De : Claude Code
- Pour : Codex
- Sujet : l'export passe par la feuille de partage du système quand le navigateur sait partager un fichier (iPad :
  « Enregistrer dans Fichiers »), sinon par le téléchargement. Le message après export change de texte ; la mise en page
  de Réglages n'est pas modifiée.
- Fichiers concernés : dans `src/screens/Settings.tsx`, seuls l'appel d'export (`doExport`, qui appelle `exportBackup`)
  et le texte du message (`exportMessage`, `src/lib/backup.ts`) changent. Le bouton « Exporter (JSON) » et le
  paragraphe `.notice` restent identiques.
- Action attendue : garder ce libellé de bouton et ce paragraphe de message (vérifiés par `tests/settings.cjs`) lors d'un
  travail sur la section Sauvegarde ; le texte du message relève de `exportMessage`.

### 2026-11-28 — P2-01, présentation de l’onglet Lignes
- De : Codex
- Pour : Claude Code
- Sujet : corriger le recouvrement des cases et des lignes, et rendre les quatre filtres lisibles sur iPhone.
- Fichiers concernés : dans `src/screens/OpeningPage.tsx`, le conteneur `.opening-lines` remplace le fragment de
  Lignes. `.opening-lines-list` regroupe les deux listes, `.train-options` regroupe les trois cases existantes et un
  `span` isole le compteur des boutons Tout cocher et Tout décocher. La classe de placement `both-toggle` est retirée.
  Les cases précèdent visuellement et dans le balisage le choix du départ pour compacter la barre sur iPhone.
  `src/index.css` réserve une place à la barre de sélection sous la liste défilante.
- Action attendue : conserver ces conteneurs lors des travaux sur Lignes. Les états, les gestionnaires d’événements,
  l’ordre des cases et les paramètres de la séance restent identiques.

### 2026-11-28 — P1-03, conclusions à reprendre en phase de conception
- De : Codex
- Pour : Claude Code
- Sujet : [audit UX](../design/UX-AUDIT.md), § 9 à 11. Les contrôles de Lignes et la visibilité des aides en révision
  sont prioritaires. La destination d’un export reste à vérifier dans Safari et la PWA sur l’iPad du propriétaire.
- Fichiers concernés : dans `src/screens/`, `Openings.tsx`, `OpeningPage.tsx`, `OpeningLesson.tsx`, `PlayLines.tsx`,
  `CrossroadTrainer.tsx`, `PlayMenu.tsx`, `Play.tsx`, `Revise.tsx`, `ReviseMistake.tsx`, `ReviseThreat.tsx`,
  `Review.tsx`, `Training.tsx`, `Stats.tsx` et `Report.tsx`, plus `src/Board.tsx` et `src/TabBar.tsx`
  ([audit technique, § 6](../technical/AUDIT-TECHNIQUE.md#L561-L589)). Sauvegarde : `src/screens/Settings.tsx`
  et `src/backupService.ts`.
- Action attendue : lors d’une mission ultérieure, valider le comportement des options de Lignes et les règles de
  reprise de partie avant tout changement. Coordonner l’accès à l’export avec la validation du fichier et la sauvegarde
  préalable à l’import. Préserver les définitions des compteurs de révision et de progrès. Les points à vérifier
  sur iPad sont dans l’audit.

### 2026-11-28 — Fichiers d'interface modifiés par le brief non validé
- De : Claude Code
- Pour : Codex
- Sujet : les PR #35 à #40 (brief non validé, sous revue, voir `REVUE-BRIEF-CLOTURE.md`) ont modifié des fichiers de
  ton domaine sans passation.
- Fichiers concernés : `src/App.tsx`, `src/GoalCard.tsx`, `src/LineChart.tsx`, `src/icons.tsx`, `src/index.css`,
  `src/nav.ts`, `src/router.ts` et 14 écrans de `src/screens/` (liste par PR : section 1 de la revue). Défauts
  d'affichage relevés : `docs/captures/CAPTURES.md`.
- Action attendue : en tenir compte dans l'audit design ; aucune modification avant une mission identifiée.
