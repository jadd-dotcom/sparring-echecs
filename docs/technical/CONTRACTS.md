# Contrats de données pour l'interface

Fonctions de logique que l'interface peut appeler sans lire leur code. Chaque contrat donne le nom, les types, les cas
sans donnée et un exemple. Toute modification d'un contrat passe par une note dans `docs/project/HANDOFF.md`.

## Classement Chess.com Rapid et paliers (P2-13)

Pour la carte « Ma progression » de l'écran Aujourd'hui. Lecture seule : rien n'est écrit dans la base.

### Appel

```ts
import { loadRapidSummary } from '../rapidRatingService';
import type { RapidSummary } from '../lib/rapidRating';

const s: RapidSummary = await loadRapidSummary();   // maintenant ; loadRapidSummary(now) pour un instant précis
```

### Types (`src/lib/rapidRating.ts`)

```ts
type RapidSummary =
  | { status: 'none' }                       // aucune partie Rapid importée de Chess.com
  | { status: 'ok'; latest: RapidPoint; milestones: MilestoneProgress; change30d: RapidChange | null };

interface RapidPoint { rating: number; date: number; gameId: number }   // date : fin de la partie, en ms

interface MilestoneProgress {
  rating: number;                 // = latest.rating
  previous: number | null;        // dernier palier atteint ; null sous 500
  next: number | null;            // prochain palier ; null à 1 800 et plus
  progress: number | null;        // de 0 à 1 entre previous et next ; null sous 500 et à 1 800 et plus
  pointsToNext: number | null;    // next − rating ; null à 1 800 et plus
  reached: number[];              // paliers atteints, du plus bas au plus haut
}

interface RapidChange { delta: number; from: RapidPoint; days: number }   // days : âge réel de `from`, de 21 à 45 (P2-16)
```

Paliers : `RAPID_MILESTONES = [500, 800, 1000, 1200, 1500, 1800]`. Un classement égal à un palier l'a atteint.

### Règles

- **Source** : uniquement les parties importées de Chess.com (`source === 'chesscom'`), en cadence Rapid
  (`ext.timeClass === 'rapid'`), avec un classement (`ext.me.rating`). Sont exclues les parties Blitz, Bullet et Daily,
  les PGN collés (pas de cadence) et les parties contre Maia.
- **Dernier classement** : celui de la partie Rapid la plus récente par date de partie. À date égale, c'est la dernière
  enregistrée qui compte.
- **Évolution sur environ 30 jours** (règle P2-16) : dernier classement moins le classement d'une partie de comparaison.
  - La partie de comparaison est jouée entre 21 et 45 jours avant aujourd'hui (`RAPID_CHANGE_WINDOW`), et c'est la plus
    proche de 30 jours ; à égalité, la plus ancienne. La partie la plus récente n'est jamais son propre point de
    comparaison.
  - `from.date` donne la date réelle de cette partie, et `days` son âge réel en jours (arrondi, de 21 à 45).
  - Sans partie dans la fenêtre, la valeur est `null` : évolution non disponible.
  - Avant P2-16, le point était la plus récente partie datant d'au moins 30 jours, sans limite d'ancienneté : « sur 30
    jours » pouvait couvrir plusieurs mois.
- **Aucune donnée** : `{ status: 'none' }`. Il n'y a jamais de valeur par défaut, et jamais le niveau de l'appli (échelle
  Maia, « 900 ») : ce sont deux échelles distinctes.

### À afficher selon le cas

| Cas | Données utiles |
|---|---|
| `status: 'none'` | état vide : aucune partie Rapid importée |
| classement < 500 | `previous: null`, `progress: null` : afficher `pointsToNext` avant 500 (ex. « encore 10 points ») plutôt qu'une barre |
| entre deux paliers | barre de `previous` à `next` remplie à `progress` |
| ≥ 1 800 | `next: null` : tous les paliers atteints |
| `change30d` présent | écrire l'âge réel, « +21 sur 27 jours » (`days`), ou la date réelle (`from.date`), plutôt que « sur 30 jours » fixe |
| `change30d: null` | pas d'écart affiché (« non disponible ») |

### Exemple

```json
{
  "status": "ok",
  "latest": { "rating": 491, "date": 1795950000000, "gameId": 214 },
  "milestones": { "rating": 491, "previous": null, "next": 500, "progress": null, "pointsToNext": 9, "reached": [] },
  "change30d": { "delta": 21, "from": { "rating": 470, "date": 1793300000000, "gameId": 180 }, "days": 31 }
}
```

Autres fonctions exportées, pures : `milestoneProgress(rating)`, `rapidPoints(games)`, `comparisonPoint(points, now)` et
`rapidSummary(games, now)`. Tests :
`src/lib/rapidRating.test.ts` et `src/rapidRatingService.test.ts`.

## Bilan de fin de révision (P2-16)

`src/lib/reviseTally.ts`, fonctions pures utilisées par `src/screens/Revise.tsx`.

```ts
type CardOutcome = 'ok' | 'ko' | 'skipped' | 'skipped-after-fail';
interface ReviseTally { ok: number; ko: number; skipped: number; presented: number }   // ok + ko + skipped = presented

tallyOutcomes(outcomes: CardOutcome[]): ReviseTally
skipOutcome(failedBefore: boolean): CardOutcome   // carte passée : après un essai raté → 'skipped-after-fail'
tallyText(t: ReviseTally): string                  // « 6 justes · 8 à retravailler · 1 passée »
```

Règles :
- chaque carte présentée compte une fois ;
- une carte passée après un essai raté compte « à retravailler » (l'essai est déjà enregistré et la carte revient
  demain) ;
- une carte passée sans essai compte « passée » ; la mention n'apparaît que s'il y en a au moins une.

## Compteurs de la révision et cartes mises de côté (P2-17)

`src/openings.ts`, pour la tuile Révision (Entraînement) et la séance du jour.

```ts
reviewCounts(): Promise<{ today: number; waiting: number; threat: number; dormant: number; reserve: number }>
```

- `today` : cartes de la Révision aujourd'hui (hors « Lis la menace ») ;
- `threat` : positions de « Lis la menace » aujourd'hui (au plus 5) ;
- `waiting` : révisions « à réviser ensuite » (cartes déjà tentées, ou apprises en leçon, échues et pas dans la file du
  jour), **sans** les nouvelles ni les cartes mises de côté (P2-19) ;
- `reserve` : nouvelles en réserve, hors file du jour : gaffes jamais tentées et positions de répertoire jamais présentées
  des ouvertures actives (P2-19) ;
- `dormant` : cartes mises de côté (`Card.dormantAt`, cartes déjà tentées en retard de plus de 30 jours) qui ne reviennent
  pas aujourd'hui ; 0 avec « sans limite ».

File du jour sous le plafond (D-020, `dailyQueue`) : 1 gaffe nouvelle et 1 position nouvelle garanties, les révisions,
d'autres nouvelles jusqu'à 2 gaffes et 1 position dans la journée, puis les cartes mises de côté.

Règle (D-019, modifiée par D-020) : une carte déjà tentée en retard de plus de 30 jours reçoit `dormantAt`, sans autre
changement. Elle revient les jours où il reste de la place après les nouvelles et les révisions. Toute écriture
qui change son échéance efface `dormantAt`. Fonctions pures : `isLongOverdue`, `isDormant`, `dormancyChanges`,
`isFreshBlunder`, `blundersShownToday`, `orderFreshBlunders`, `dailyQueue`, `splitThreat` (`src/lib/dailyPlan.ts`). Tests : `src/lib/dailyPlan.test.ts`, `src/reviewQueue.test.ts`,
`src/db.test.ts`, `src/dbMigration.test.ts`.
