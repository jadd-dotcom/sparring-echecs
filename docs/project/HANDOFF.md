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
