# État du chantier

Mis à jour le 29/11/2026.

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
P2-11 — Présentation jeu vidéo sur Ardoise (Codex). Deux variantes statiques pour Aujourd’hui, Entraînement et
Partie, dans les deux orientations. [Maquettes, captures et sources de données](../design/p2-11/SYNTHESE.md)
soumises au propriétaire.

P2-08 — File de révision (M2 et M4, D-017) fusionnée dans `main` (PR #50). Vérification sur l’iPad du propriétaire à consigner.

P2-12 — Parcours « 10 coups contre Maia » du contrôle `build` fiabilisé (Claude Code), fusionné dans `main` (PR #54) ;
contrôle et publication de `main` (`5625568`) réussis.

P2-13 — Classement Rapid et paliers (Claude Code) : `loadRapidSummary()`, contrat dans
[CONTRACTS.md](../technical/CONTRACTS.md), fusionné dans `main` (PR #55).

P2-15 — Parcours d'import Chess.com fiabilisé (Claude Code). Le délai fixe de 60 s du test était trop court pour un
import limité par le processeur ; la PR #56 ne dégrade pas l'import (mêmes durées que `main`). `tests/report.cjs` vérifie
« ce que je pensais » dans le PGN annoté ([TESTS.md](../technical/TESTS.md)). PR « P2-15 : parcours d'import Chess.com
fiabilisé », soumise à validation.

## Blocages
Aucun.

## Prochaine étape
Choix du propriétaire sur les maquettes P2-11. La mise de côté des cartes très en retard (M3, D-014) relève d’une
mission distincte. Travail des PR #35 à #40 conservé (D-011).
