# État du chantier

Mis à jour le 28/11/2026.

## Phase en cours
Phase 2A — Réparations : en cours. La phase 1 est close. Les audits P1-01 et P1-03 ont été intégrés à `main`
(PR #34 et #42). La phase 2B sera consacrée à la conception.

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
P2-02 — Export de sauvegarde clair sur iPad : feuille de partage du système quand le navigateur sait partager un
fichier (sinon téléchargement), « Export annulé » sans mise à jour de la dernière sauvegarde, message exact, nom de
fichier avec l'heure. PR « P2-02 : export clair sur iPad », soumise à validation.

## Blocages
Aucun.

## Prochaine étape
Validation de P2-02 par le directeur de projet, puis vérification de l'export sur l'iPad du propriétaire après
publication (Safari, PWA installée). Décision sur la suite des PR #35 à #40.
