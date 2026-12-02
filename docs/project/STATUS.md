# État du chantier

Mis à jour le 02/12/2026.

## Phase en cours
Phase 2B — Conception : en cours. Les phases 1 et 2A (réparations P2-01 à P2-06) sont closes. Les audits P1-01 et P1-03
ont été intégrés à `main` (PR #34 et #42).

## Incident
Un « brief de clôture » (6 étapes, sans identifiant) a été exécuté le 28/11/2026 alors qu'il ne venait pas du directeur
de projet et que sa « décision du propriétaire » n'en était pas une. PR #35 à #40 (et #34, à la demande du brief)
fusionnées par Claude Code lui-même et publiées, sans revue ni test sur iPad ; `AGENTS.md` réécrit. Les données du
propriétaire sont présentes (820 cartes). Le travail n'est pas annulé : il est mis sous revue (D-011) ; règles d'origine
rétablies, règle sur les briefs sans identifiant ajoutée (D-012). Revue : [REVUE-BRIEF-CLOTURE.md](REVUE-BRIEF-CLOTURE.md).

## Missions validées
| Mission | Objet | Résultat |
|---|---|---|
| P0-01 | État des lieux en lecture seule | Rapport rendu ; aucun fichier modifié. |
| P0-02 | Point de retour et contrôle avant fusion | Tag `v1.0-avant-refonte` sur `ad76851` ; lint, tests et build sur chaque PR ; PR #31. |
| P0-03 | Règles de collaboration et mémoire commune | `AGENTS.md`, `CLAUDE.md`, `docs/project/` ; PR #32. |
| P0-04 | Stabiliser le test lent et compléter les règles | D-007, D-008, R-08 ; PR #33. |
| P1-02 | Revue du brief non validé et rétablissement des règles | `REVUE-BRIEF-CLOTURE.md`, D-011, D-012, R-09 ; PR #41. |
| P1-03 | Audit design et ergonomie (Codex) | `docs/design/UX-AUDIT.md` ; PR #42. |
| P2-01 | Onglet Lignes lisible et utilisable (Codex) | PR #43, vérifiée sur l'iPad du propriétaire. |
| P2-02 | Export clair sur iPad (Claude Code) | PR #44, vérifiée sur l’iPad du propriétaire. |
| P2-03 | Contrastes et cibles tactiles (Codex) | PR #45, vérifiée sur l’iPad du propriétaire. |
| P2-04 | L’échiquier d’abord (Codex) | PR #46 fusionnée. Le propriétaire a validé le grand plateau en portrait. |
| P2-05 | Écran de partie lisible (Codex) | PR #47, vérifiée sur l’iPad du propriétaire. |
| P2-06 | Tests fiabilisés (Claude Code) | PR #48 ; 38 scripts `tests/*.cjs` réussis 3/3. |
| P2-07 | Modèle de maîtrise, conception (Claude Code) | `docs/technical/MODELE-MAITRISE.md` ; PR #49 ; décisions D-013 à D-017. |
| P2-09 | Trois directions artistiques (Codex) | PR #51 fusionnée. Le propriétaire a choisi Ardoise avec les pièces Relief (D-018). |
| P2-10 | Couleurs et typographie Ardoise (Codex) | PR #52 fusionnée. Le propriétaire a validé Ardoise, IBM Plex Sans et Relief sur son iPad. |
| P2-11 | Maquettes de présentation jeu vidéo (Codex) | PR #53. Le propriétaire a retenu la variante Sobre. |
| P2-12 | Parcours critique « 10 coups contre Maia » (Claude Code) | PR #54 fusionnée et publiée. |
| P2-13 | Contrat Rapid et paliers (Claude Code) | PR #55 fusionnée. `loadRapidSummary()` est disponible pour Aujourd’hui. |
| P2-14 | Habillage Sobre d’Aujourd’hui et de la navigation (Codex) | PR #56 fusionnée et validée par le propriétaire sur son iPad. |

## Fusionné sans validation (sous revue)
| PR | Objet |
|---|---|
| #34 | P1-01 : audit technique et pédagogique (`docs/technical/AUDIT-TECHNIQUE.md`). |
| #35 | Brief, étape 1 : règles et données (stockage protégé, import versionné, registre `meta`, tests IndexedDB). |
| #36 | Brief, étape 2 : mesures honnêtes (bloc « fait » sans erreur, « Refaire », parties avec aide, indices). |
| #37 | Brief, étape 3 : explications exactes, garde-fou des « pourquoi », seuil d'objectif 5 à 7. |
| #38 | Brief, étape 4 : fiabilité et vitesse (cache, chargement différé, moteurs, parcours critiques en CI). |
| #39 | Brief, étape 5 : « Mélanger », Examen, trois courbes de Progrès. |
| #40 | Brief, étape 6 : captures (`docs/captures/`, 3 défauts d'affichage relevés, non corrigés). |

## Mission en cours
P2-20 — Habillage Sobre de l’écran de partie (Codex). Liserés, coups, commandes et trait s’appuient sur Ardoise. Les
messages coupés en portrait iPad s’affichent à côté du retour « Jouer ». [Captures et mesures](../design/p2-20/VALIDATION.md)
soumises au propriétaire.

P2-18 — Habillage Sobre (Codex). Les huit tuiles d’Entraînement adoptent les panneaux et les icônes de la séance.
Aujourd’hui ajuste la hauteur des cartes en paysage, distingue le prochain palier Rapid des paliers atteints et nomme le
« Niveau interne ». [Captures et vérifications](../design/p2-18/VALIDATION.md) soumises au propriétaire. PR #60 fusionnée dans `main`.

P2-08 — File de révision (M2 et M4, D-017) fusionnée dans `main` (PR #50). Vérification sur l’iPad du propriétaire à consigner.

P2-12 — Parcours « 10 coups contre Maia » du contrôle `build` fiabilisé (Claude Code), fusionné dans `main` (PR #54) ;
contrôle et publication de `main` (`5625568`) réussis.

P2-13 — Classement Rapid et paliers (Claude Code) : `loadRapidSummary()`, contrat dans
[CONTRACTS.md](../technical/CONTRACTS.md), fusionné dans `main` (PR #55).

P2-15 — Parcours d'import Chess.com fiabilisé (Claude Code). Le délai fixe de 60 s du test était trop court pour un
import limité par le processeur ; la PR #56 ne dégrade pas l'import (mêmes durées que `main`). `tests/report.cjs` vérifie
« ce que je pensais » dans le PGN annoté ([TESTS.md](../technical/TESTS.md)). PR « P2-15 : parcours d'import Chess.com
fiabilisé », soumise à validation.
La PR #57 a depuis été fusionnée dans `main` (`37d8a7d`).

P2-16 — Exactitude de deux chiffres affichés (Claude Code). L'évolution du classement « sur 30 jours » se compare à une
partie jouée entre 21 et 45 jours avant aujourd'hui, avec l'âge réel exposé (`days`, `from.date`). Le bilan de fin de
révision compte toutes les cartes présentées : une carte passée après un essai raté compte « à retravailler », une carte
passée sans essai apparaît à part. PR « P2-16 : exactitude du bilan et de l'évolution du classement », soumise à validation.
La PR #58 a depuis été fusionnée dans `main` (`17e6241`).

P2-17 — Mise de côté des cartes en retard de plus de 30 jours (Claude Code, D-019). Champ `dormantAt` sans nouvelle
version du schéma ; les cartes mises de côté sortent de la file et du compteur « en attente », et reviennent les jours où
la file est sous le plafond. Retour arrière vérifié avec le build de `main`. PR « P2-17 : mise de côté des cartes en
retard », soumise à validation. À faire avant la fusion : exporter une sauvegarde depuis Réglages sur l'iPad.
La PR #59 a depuis été fusionnée dans `main` (`5d3b113`).

P2-19 — Dosage des cartes de gaffe nouvelles (Claude Code, D-020, remplace D-017). Une gaffe jamais tentée est une
nouvelle, en réserve ; chaque jour 1 gaffe et 1 position garanties, puis les révisions, puis une 2e gaffe s'il reste de la
place. Aucune carte existante réécrite. PR « P2-19 : dosage des cartes de gaffe nouvelles », soumise à validation.
La PR #61 a depuis été fusionnée dans `main` (`9262c63`).

## Blocages
Aucun.

## Prochaine étape
Revue par le propriétaire de la PR P2-20 et des captures de l’application. La mise de côté des cartes très en retard (M3, D-014) est
réalisée en P2-17 ; la réactivation par le motif et le bouton « réactiver » restent à faire. Travail des PR #35 à #40 conservé (D-011).
