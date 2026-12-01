# Modèle de maîtrise — conception (P2-07)

Rédigé le 29/11/2026 sur `main` = `68d7af2`. Document de conception : aucun code n'est modifié. Les renvois `fichier:ligne`
désignent l'état de `main` à cette date. « Hypothèse » marque ce qui est supposé ; « non vérifié » ce qui n'a pas pu être
contrôlé. Les simulations ont été faites avec un script temporaire hors du dépôt (paramètres en annexe A).

## Synthèse (une page, sans jargon)

**Le problème.** L'appli sait dire quelles cartes sont « à revoir aujourd'hui », mais pas ce que tu as vraiment appris. Chaque
exercice (cartes, leçons, lignes, carrefours, pièges, mats, échiquier) compte à sa façon, et rien ne distingue « j'ai vu la
solution », « je l'ai trouvée seul », « je m'en souviens un mois plus tard » et « je ne fais plus la faute en partie ».

**La proposition.** Un même langage pour tout :
- **Vu** : la position ou l'idée t'a été montrée ;
- **Réussi seul** : tu l'as trouvée du premier coup, sans indice ;
- **Retenu** : tu l'as encore trouvée seul au moins 7 jours plus tard (puis 30 jours : « ancré ») ;
- **Appliqué en partie** : dans tes vraies parties (Maia et Chess.com), tu ne fais plus la faute, ou tu joues le bon coup.

Les trois premiers niveaux se calculent avec ce que l'appli enregistre déjà. Le quatrième se calcule pour les ouvertures, les
pièges et les fautes typiques (pièce en prise, menace ignorée), pas pour chaque position isolée.

**Ce que dit la simulation de tes révisions** (820 cartes, plafond de 15 par jour, sur des données d'exemple réalistes) :
- avec le rythme actuel de nouvelles cartes (une partie analysée par jour), **la pile « en attente » grossit, quel que soit le
  moteur de révision** : environ 660 cartes en attente après 90 jours ;
- remplacer le moteur actuel par **FSRS** (moteur plus moderne, utilisé par Anki) ne réduit l'attente que d'environ 10 %, et laisse
  moins de cartes bien sues au bout de 90 jours ;
- trois réglages simples font beaucoup plus :
  1. **revoir d'abord les cartes devenues dues récemment**, au lieu des plus anciennes : la réussite du premier coup double
     (29 % → 57 %) ;
  2. **créer moins de cartes après chaque partie** (par exemple les gaffes seulement) ;
  3. **mettre de côté les cartes en retard de plus de 30 jours** (elles restent dans la base et reviennent si la faute se
     reproduit) : la pile tombe à environ 80 cartes au lieu de 660.

**Recommandation.** Ne pas changer de moteur maintenant. D'abord : niveaux de maîtrise et indicateurs calculés, ordre de la file,
création de cartes mieux dosée, mise de côté. Puis, après deux ou trois mois d'historique complet (avec les indices), comparer
FSRS à l'existant sur tes vraies données avant de décider. Rien de tout cela n'exige de modifier la structure de la base.

**Cinq décisions sont à prendre** (§ 9) : nombre de cartes créées par partie, mise de côté des cartes très en retard, statut de
l'historique d'avant le 28/11, calendrier de FSRS, place des ouvertures quand la pile est grande.

---

## 1. Unité d'apprentissage

### 1.1 Ce qui existe

| Mode | Ce qui est mesuré aujourd'hui | Stockage | États |
|---|---|---|---|
| Carte d'erreur (`mistake`) | une position d'une de mes parties, un coup juste attendu | `cards` ; type `src/db.ts:85` ; tentatives `src/db.ts:106` | échéance seule (`src/lib/srs.ts:27-32`) |
| Drill (`drill`) | une position de mon répertoire où je joue | `cards`, `key` = position (`src/openings.ts:149`) | `due = 'new'` puis échéance (`src/db.ts:146`) |
| Lis la menace (`threat`) | une position après un coup adverse : lire la menace puis la parer | `cards`, clé `threat:<partie>:<demi-coup>` (`src/lib/threatCards.ts:25`) | échéance |
| Mat (`mate`) | une position de mat élémentaire ratée | `cards` (`src/matesService.ts:84`) | échéance |
| Piège (`trap`) | un piège maîtrisé, à revoir | `cards` (`src/trapService.ts:26-31`) | échéance |
| Pièges (exercices) | un piège : « Défends-toi » et « Punis-le » | meta `traps` (`src/trapService.ts:14-34`) | nouveau, en cours, maîtrisé (`src/lib/traps.ts:86-89`) |
| Carrefours | une position de choix dans une ouverture | meta `crossroads:<ouverture>` (`src/lib/crossroadTrainer.ts:9`) | étape, « maîtrisée » dès l'étape 2 (`src/crossroadService.ts:16`) |
| Lignes | une ligne complète d'une ouverture | meta `lineProgress` (`src/lib/lineTrainer.ts:12-15`) | `ok`, `redo` |
| Leçons | un bloc d'une leçon | meta `lessonState:<ouverture>` (`src/lib/lessonPlan.ts:20`) | pas commencé, en cours, à revoir, fait (`src/lib/lessonPlan.ts:42-63`) |
| Échiquier | un niveau, un chapitre | meta `boardProgress` (`src/lib/board/levels.ts:107-109`) | validé, à revoir (J+1, J+3, J+7, puis 7 j : `:113-115`) |
| Mats élémentaires | un type de finale (D+R contre R…) | `mateRuns` | série de 3 réussites (`src/lib/mates.ts:24`, `:187-199`) |
| Objectifs | une faute typique dans mes parties | meta `goals` | maîtrisé si assez de parties propres (`src/lib/goals.ts:112-125`) |

### 1.2 Définition proposée : deux étages

- **Élément** : une question précise qui a une bonne réponse vérifiable. C'est une position et le coup attendu (carte, position
  de carrefour), une ligne, ou un piège. C'est à cet étage que l'on mesure « vu », « réussi seul » et « retenu ».
- **Notion** : la famille à laquelle appartient l'élément, celle qui se retrouve en partie.

| Notion | Éléments qui en relèvent | Lien avec les données existantes |
|---|---|---|
| Motif de faute (`piece-en-prise`, `menace-ignoree`, `mat-ouvert`, `mat-rate`, `gain-rate`, `autre`) | cartes d'erreur, cartes « Lis la menace » | motif de l'erreur dans l'analyse de la partie (`src/lib/report/motifs.ts:7`, `:79-89`), retrouvé pour une carte par sa partie (`src/openings.ts:201`) ; une carte menace relève de `menace-ignoree` |
| Ouverture (et ses lignes) | drill, carrefours, lignes, blocs de leçon | `openingId` des cartes ; clés `crossroads:` et `lessonState:` ; `lineProgress` |
| Piège | exercices de piège, carte `trap` | `trapId` |
| Finale de mat | exercices et cartes `mate` | `mateLevel` |
| Géométrie de l'échiquier | niveaux et chapitres | `boardProgress` (gardé à part : il a déjà ses propres épreuves chronométrées) |

Cette définition ne crée ni table ni identifiant : elle se calcule depuis les champs présents. Une carte d'erreur ne stocke
pas son motif ; on le lit dans la partie. Le stocker est une option d'optimisation (§ 5).

### 1.3 Pourquoi pas une seule unité

Une position tirée d'une de mes parties ne se représente presque jamais telle quelle. « Appliqué en partie » n'a donc pas de
sens pour elle, mais en a pour son motif. À l'inverse, une position de répertoire ou de piège se représente à l'identique en
partie, et on peut la suivre exactement. D'où les deux étages.

## 2. Niveaux

### 2.1 Base proposée par le brief, et amendement

La base « vu, réussi sans aide, retenu à distance, réussi en partie réelle » est la bonne. Trois amendements :

1. **« Réussi en partie réelle » est un niveau de notion**, pas d'élément (§ 1.3). Exception : les positions de répertoire et
   de pièges, suivies exactement.
2. **« Retenu » a deux paliers** : 7 jours (« retenu ») et 30 jours (« ancré »). C'est ce que demandent les indicateurs de
   rappel (§ 6), et c'est ce qui permettra de retirer une carte au lieu de la revoir indéfiniment.
3. **Une réussite n'est autonome que si l'on sait qu'elle l'est.** Les tentatives d'avant le 28/11/2026 n'ont pas de compteur
   d'indices (`src/db.ts:106`, champ `hints` facultatif) alors qu'une carte d'erreur était réussie avec un indice permis
   (`src/screens/ReviseMistake.tsx:57`). Elles valent donc « réussi, aide non mesurée » (décision n°3, § 9).

### 2.2 Définition des niveaux d'un élément

« Tentative du jour » : la première tentative de l'élément ce jour-là. Les suivantes du même jour (« Refaire », essais après
correction) ne comptent pas pour la maîtrise, comme le fait déjà `src/lib/progressCurves.ts:32-35`.

| Niveau | Preuve exigée | Données existantes | Ce qui le fait redescendre |
|---|---|---|---|
| 0. Nouveau | aucune présentation | carte `due = 'new'` (`src/db.ts:146`), élément absent des progressions | — |
| 1. Vu | présenté, ou solution montrée | au moins une tentative (`attempts`), un bloc regardé (`watched`, `src/lib/lessonPlan.ts:20`), une présentation de drill (`src/screens/Revise.tsx:136-139`) | ne redescend pas |
| 2. Réussi seul | une tentative du jour juste, du premier coup, **sans indice** | `ok && hints === 0` (`src/screens/ReviseMistake.tsx:59`, `src/screens/ReviseThreat.tsx:60`, `src/lib/crossroadTrainer.ts:56-59`, `src/lib/lineTrainer.ts:124-127`) ; pièges : `clean` (`src/trapService.ts:17`) ; leçons : `clean` (`src/screens/OpeningLesson.tsx:144`) | une tentative du jour ratée, ou réussie avec indice, ramène à 1 |
| 3a. Retenu | niveau 2 obtenu au moins 7 jours après la tentative précédente de cet élément | dates des tentatives | idem ; si l'élément dépasse son échéance de plus de 30 jours sans être revu, il passe « à confirmer » (affiché, sans perte de niveau) |
| 3b. Ancré | niveau 2 obtenu au moins 30 jours après la précédente | dates des tentatives | idem |
| 4. Appliqué en partie (répertoire et pièges) | position atteinte en partie non assistée et bon coup joué | parties (`uci`, `myColor`, `assisted`) + index du répertoire (`src/lib/repertoire.ts:287-304`) ; pièges : position critique (`src/lib/traps.ts:96-112`) | sortie du répertoire par moi sur cette position (`bookExit.by === 'me'`, `src/lib/repertoire.ts:277-284`), ou chute dans le piège en partie |

Une redescente ne supprime rien : l'historique des tentatives reste, et un élément qui a déjà été « retenu » est signalé comme
tel (réapprentissage plus rapide attendu, hypothèse).

### 2.3 Niveau d'une notion

| Niveau | Règle | Données |
|---|---|---|
| Vu | au moins un élément vu | — |
| Réussi seul | au moins 3 éléments distincts au niveau 2 ou plus | tentatives |
| Retenu | au moins 60 % des éléments revus depuis plus de 7 jours sont au niveau 3, sur au moins 5 éléments | tentatives |
| Appliqué en partie | motifs : règle des objectifs, sur les 10 dernières parties mesurées (`src/lib/goals.ts:44-48`, `:112-125`) ; ouverture : au moins 80 % des positions de répertoire atteintes en partie jouées juste sur les 10 dernières parties de l'ouverture ; piège : rencontré en partie et évité | parties analysées non assistées (`src/lib/goals.ts:55-57`) |

Les seuils (3 éléments, 60 %, 80 %) sont des propositions à valider (hypothèse).

## 3. « Réussi en partie réelle »

### 3.1 Mesurable aujourd'hui

| Notion | Comment | Preuves dans le code | Limite |
|---|---|---|---|
| Ouverture, position par position | rejouer chaque partie sur l'index du répertoire : avant la sortie, chaque position où je joue et où mon coup est dans le répertoire est réussie ; la position de sortie par moi est ratée | `findBookExit` (`src/lib/repertoire.ts:287-304`) ; sortie enregistrée pour les parties à thème (`src/openings.ts:267-273`) et les parties Chess.com (`src/chesscomImport.ts:63`, `src/openings.ts:255`) | aujourd'hui seule la sortie est gardée ; la liste des positions réussies est à recalculer (calcul rapide, sans moteur) |
| Piège, chute | position critique atteinte avec mon trait et coup fautif joué | `fallsInGames` (`src/lib/traps.ts:96-112`) | — |
| Piège, évitement | même parcours : position critique atteinte avec mon trait et **autre** coup joué | à ajouter dans la même boucle (`src/lib/traps.ts:105-106`) | petite extension |
| Motifs de faute, par partie | gaffes par motif dans chaque partie analysée, hors parties avec aide | `blundersByMotif` (`src/lib/goals.ts:60-68`), courbe « pièces données » (`src/lib/progressCurves.ts:14-19`), exclusion des parties avec aide (`src/lib/goals.ts:55-57`) | compte les fautes, pas les occasions (voir 3.2) |
| Classement réel | classement Rapid des parties Chess.com importées | `src/lib/progressCurves.ts:46-50` | indicateur de résultat, pas de maîtrise |

### 3.2 Non mesurable aujourd'hui

- **Les occasions réussies d'un motif.** Le détail (menace, réfutation, motif) n'est calculé que pour les erreurs et les gaffes
  (`src/analysis.ts:104`). On sait que j'ai laissé une pièce en prise, mais pas combien de fois j'ai eu à protéger une pièce
  attaquée et l'ai fait. Le mesurer demande de calculer la menace adverse sur tous mes coups : environ une recherche Stockfish
  de plus par coup (coût non mesuré, hypothèse : de l'ordre du doublement du temps d'analyse).
- **Le lien entre une carte d'erreur précise et une partie ultérieure** : la position ne revient presque jamais (§ 1.3).
- **Les mats élémentaires en partie** : aucune détection de finale R+D contre R ou R+T contre R dans les parties (non vérifié
  qu'il y en ait dans les 216 parties du propriétaire).
- **Les parties Chess.com non analysées** : sans analyse, pas de motifs (seule la sortie de répertoire, qui ne demande pas de
  moteur, reste calculable).

### 3.3 Règle proposée

Pour un motif, « appliqué en partie » reprend la règle de maîtrise des objectifs, déjà validée et testée (seuil selon le point
de départ, entre 5 et 7 parties propres sur 10, `src/lib/goals.ts:44-48`). On ne crée pas une seconde définition. Le taux
d'erreurs par partie est affiché à côté, sans jugement, tant que les occasions ne sont pas mesurées.

## 4. Moteur de révision : actuel contre FSRS

### 4.1 Les deux systèmes

| | Actuel | FSRS (ts-fsrs) |
|---|---|---|
| Principe | paliers fixes 1, 3, 7, 14, 30 jours ; échec → retour à 1 jour (`src/lib/srs.ts:2`, `:27-32`) ; le palier de 30 jours se répète sans fin, aucune carte n'est retirée | modèle de mémoire par carte (stabilité, difficulté) qui fixe l'intervalle pour viser un taux de rappel choisi (par défaut 90 %) ; intervalles croissants sans plafond pratique |
| Notes | réussi / raté | Again (raté), Hard (difficile), Good (réussi), Easy (facile) |
| Bénéfice attendu | simple, prévisible, compréhensible | moins de révisions pour les cartes faciles, retours plus rapprochés pour les difficiles ; possibilité d'ajuster les paramètres à l'historique du joueur |
| Poids | 34 lignes (`src/lib/srs.ts`) | ts-fsrs 5.4.2 (licence MIT, Node ≥ 20) : 21,3 kB minifié, 6,7 kB compressé (mesuré avec esbuild sur `fsrs`, `generatorParameters`, `createEmptyCard`, `Rating`). La version 6 exige Node ≥ 24 ; le CI utilise Node 22 (`AGENTS.md`). |
| Risques | charge qui croît avec le nombre de cartes ; cartes faciles revues tous les 30 jours sans fin | paramètres par défaut appris sur des utilisateurs d'Anki, pas sur des positions d'échecs à 490 Elo ; intervalles très longs sur les cartes réussies (3, 14, 57, 196 jours après des « Good » successifs, mesuré) ; une dépendance de plus ; nouveaux champs par carte |

### 4.2 Traduction des résultats actuels en notes

| Résultat enregistré | Note FSRS | Remarque |
|---|---|---|
| Juste du premier coup, sans indice (`ok && hints === 0`) | Good | |
| Juste avec 1 indice (carte d'erreur, menace : `src/screens/ReviseMistake.tsx:57`, `src/screens/ReviseThreat.tsx:67`) | Hard | |
| Raté, ou 2 indices et solution montrée | Again | |
| « Refaire » le même jour (`retry`, `src/lib/crossroadTrainer.ts:56`) | ignoré | seule la tentative du jour compte |
| Juste, avant le 28/11/2026 (pas de champ `hints`) | Good | **hypothèse** : peut surestimer, car une réussite avec un indice comptait aussi |
| Easy | jamais | l'appli ne mesure ni le temps de réponse ni l'aisance |

### 4.3 Reprise de l'historique des 820 cartes

Pour chaque carte, on part d'une carte vierge à sa date de création et on rejoue les tentatives du jour dans l'ordre. Mesure sur des données d’exemple (6 tentatives par carte) :
4 920 tentatives sur 820 cartes rejouées en 26 ms. Les cartes jamais revues (drill `new`) gardent leur statut. La reprise est
déterministe : on peut la refaire à tout moment, et revenir en arrière en gardant `step` et `due` (§ 5).

### 4.4 Simulation

**Méthode** (paramètres complets en annexe A). Un paquet d'exemple est construit en simulant 75 jours d'usage avec le moteur
actuel. Ensuite, 90 jours sont simulés avec chaque moteur, à partir du même paquet et avec les mêmes événements futurs. Les
mêmes 20 graines sont utilisées pour tous les moteurs.

- **Mémoire « réelle »** (hypothèse) : chaque carte a une difficulté et une demi-vie. La probabilité de trouver le coup est
  `plancher + (1 − plancher) × 2^(−jours / demi-vie)`. Ce modèle est volontairement différent de celui de FSRS, pour ne pas
  avantager FSRS par construction.
- **Paquet au jour 0** : 824 cartes [804–846], dont environ 510 positions de répertoire (465 jamais présentées), 225 cartes
  d'erreur, 83 menaces, 15 pièges et 13 mats. 256 sont échues [227–287], soit 241 en attente au-delà des 15 du jour
  [212–272]. C'est voisin du propriétaire (820 cartes, 205 en attente).
- **Arrivées par jour** (hypothèse : une partie analysée par jour) : 3 cartes d'erreur, 0,9 menace, 0,12 mat, 0,12 piège.

**Résultats au jour 90** (moyenne sur 20 graines, entre crochets les 10e et 90e centiles) :

| Scénario | Moteur | En attente | Réussite du 1er coup | Cartes sues (rappel ≥ 80 %) | Demi-vie ≥ 30 j |
|---|---|---|---|---|---|
| A. File actuelle (plus anciennes d'abord), toutes les erreurs en cartes | actuel | 664 [621–680] | 29 % | 98 [86–109] | 88 |
| | actuel prolongé (60, 120, 240 j, retrait) | 642 [612–667] | 28 % | 89 | 91 |
| | FSRS 90 % | 594 [552–631] | 25 % | 61 [54–68] | 81 |
| | FSRS 85 % | 535 [494–579] | 24 % | 54 | 75 |
| B. Plus récemment dues d'abord | actuel | 594 [560–624] | 57 % | 113 [99–129] | 108 |
| | FSRS 90 % | 558 [502–597] | 52 % | 96 | 106 |
| C. Moitié des erreurs en cartes | actuel | 525 [494–562] | 30 % | 103 | 91 |
| | FSRS 90 % | 458 [434–493] | 26 % | 62 | 83 |
| D. B + C | actuel | 454 [427–479] | 56 % | 111 | 108 |
| | FSRS 90 % | 415 [380–453] | 52 % | 98 | 109 |
| E. D + mise de côté au-delà de 30 jours de retard | actuel | **83** [71–106] (371 mises de côté) | 56 % | 111 | 108 |
| | FSRS 90 % | 82 [55–101] (333 mises de côté) | 52 % | 98 | 109 |
| F. Plafond 25 au lieu de 15 | actuel | 598 [544–648] | 30 % | 140 | 110 |
| | FSRS 90 % | 544 [495–568] | 26 % | 91 | 91 |

**Charge et pile en attente dans le temps** (scénario A) :

| | Jour 1 : à faire / en attente | Jour 30 | Jour 60 | Jour 90 |
|---|---|---|---|---|
| Actuel | 267 / 252 | 417 / 402 | 537 / 522 | 679 / 664 |
| FSRS 90 % | 219 / 204 | 356 / 341 | 478 / 463 | 609 / 594 |
| FSRS 85 % | 193 / 178 | 301 / 286 | 434 / 419 | 550 / 535 |

Au jour 1, la reprise de l'historique par FSRS repousse une partie des cartes : l'attente passe de 252 à 204. L'écart se
maintient (environ −70 cartes) sans arrêter la croissance.

**Sensibilité.** Avec une mémoire plus facile (plancher 0,05 à 0,20, demi-vie initiale 2 à 8 jours), les conclusions sont les
mêmes. Scénario A : actuel 663 en attente et 123 cartes sues, FSRS 90 % 603 et 76. Scénario B : actuel 577 et 139, FSRS 90 % 539
et 116. Avec un plafond de 30, 40 ou 60 par jour, l'attente au jour 90 vaut 566, 500 et 350 : même un plafond de 60 ne vide pas
la pile.

**Lecture.**
1. Le moteur n'est pas le goulot. Avec environ 4 nouvelles cartes par jour, des échecs fréquents (un échec ramène à J+1) et
   15 révisions, la pile croît dans tous les cas.
2. La file actuelle revoit d'abord les cartes les plus en retard (`src/lib/dailyPlan.ts:27`, `src/openings.ts:178`). Ce sont
   les plus oubliées : 88 % des révisions se font quand le rappel est déjà sous 50 %, et la réussite tombe à 29 %. Revoir
   d'abord les cartes devenues dues récemment double la réussite et augmente les cartes durablement sues.
3. FSRS avec ses paramètres par défaut espace davantage les cartes réussies. Sur des positions difficiles, cela produit plus
   de révisions tardives et moins de cartes sues au jour 90 (61 contre 98). FSRS pourrait mieux faire avec des paramètres
   ajustés à l'historique du joueur, mais cela demande un historique complet, avec les indices, qui n'existe que depuis le
   28/11.
4. Les positions de répertoire jamais présentées le restent (465 sur 90 jours), car les nouvelles positions passent après
   toutes les cartes échues (`src/openings.ts:191`). C'est cohérent avec « la sécurité des pièces d'abord », mais l'ouverture
   n'avance plus du tout (décision n°5).

Ces chiffres dépendent du modèle de mémoire (hypothèse). Ce sont des comparaisons entre moteurs, pas des prévisions. Ils
n'ont pas été calés sur l'export réel du propriétaire (non vérifié).

### 4.5 Recommandation

**Ne pas changer de moteur maintenant.** À la place, dans l'ordre :
1. calculer les niveaux et les indicateurs (§ 2, § 6) avec le moteur actuel ;
2. revoir d'abord les cartes devenues dues récemment, et mettre de côté les cartes très en retard (§ 8, missions M2 et M3) ;
3. doser la création de cartes après une partie (décision n°1) ;
4. dans deux à trois mois, avec au moins 1 000 tentatives notées avec leurs indices (hypothèse sur le volume nécessaire),
   comparer hors ligne, sur l'historique réel, la prédiction du moteur actuel et celle de FSRS (paramètres par défaut et
   ajustés). Ne passer à FSRS que s'il prédit mieux les réussites du joueur (mission M8).

Pourquoi : le gain simulé de FSRS est faible et parfois négatif, il ajoute une dépendance et des champs, et l'effet principal
vient de réglages de file et de dosage qui ne coûtent presque rien.

## 5. Données

### 5.1 Ce qu'il faut ajouter

| Ajout | Où | Nécessaire pour | Obligatoire ? |
|---|---|---|---|
| Aucun champ pour les niveaux 1 à 3 | — | calculés à la lecture depuis `attempts` (comme le statut des leçons, `src/lib/lessonPlan.ts:58-63`) | — |
| `dormantAt?: number` sur `Card` | `src/db.ts:87-129` | mise de côté d'une carte très en retard (mission M3) | oui pour M3 |
| `motif?: Motif` sur `Card` (erreurs) | idem | éviter de relire la partie pour connaître le motif (`src/openings.ts:201`) | non (optimisation) |
| Clé `meta` `masteryCache` | `src/metaKeys.ts:59-66` | mise en cache des preuves en partie (recalculables) | non ; si ajoutée, déclarée au registre et testée (`src/metaKeys.test.ts`) |
| Champs FSRS (`stability`, `difficulty`, `lastReview`…) sur `Card` | idem | seulement si FSRS est adopté (mission M8) | non |

### 5.2 Migration

- **Aucune migration Dexie** : les champs ajoutés sont facultatifs et non indexés. Le schéma reste en version 3
  (`src/db.ts:208-220`).
- **Format de sauvegarde inchangé** : `BACKUP_VERSION` reste à 3 (`src/lib/backup.ts:5`). Un champ facultatif en plus est
  conservé par l'export et l'import actuels, et ignoré par le code du tag `v1.0-avant-refonte` (testé en P1-02,
  `docs/project/REVUE-BRIEF-CLOTURE.md`, § 3).
- **Mise de côté** : on garde `due` tel quel et on ajoute `dormantAt`, au lieu d'une valeur spéciale de `due` comme `'new'`.
  Avec une valeur spéciale, un retour arrière cacherait ces cartes pour toujours. Avec `dormantAt`, l'ancien code les revoit
  simplement comme échues.

### 5.3 Compatibilité des sauvegardes

| Sens | Effet |
|---|---|
| Nouvelle version → ancienne (tag ou `main` actuel) | import accepté (version 3) ; `dormantAt`, `motif` et `masteryCache` ignorés ; les cartes mises de côté redeviennent des cartes échues |
| Ancienne → nouvelle | import accepté ; aucune carte mise de côté ; niveaux recalculés depuis `attempts` |
| Si FSRS est adopté plus tard | ses champs restent facultatifs ; une sauvegarde sans eux est reprise en rejouant l'historique (§ 4.3) ; pas de version 4 tant que la structure ne change pas |

### 5.4 Retour arrière

1. Avant chaque mission qui écrit des données : export depuis Réglages (le parcours d'export est en place, P2-02).
2. Les niveaux sont calculés et jamais écrits : rien à défaire.
3. Mise de côté : un bouton ou une fonction « réactiver les cartes mises de côté » retire `dormantAt` ; un retour au code
   précédent les réactive de lui-même.

   **Réalisé en P2-17 (D-019)**, avec ces points tranchés :
   - seuil : retard de plus de 30 jours (`due < aujourd'hui − 30`) ; 30 jours exactement : la carte reste dans la file ;
   - marquage à chaque calcul de la file du jour (`syncDormant`, `src/openings.ts`), une même heure pour tout le passage,
     sans effet s'il n'y a rien à changer ;
   - retour : les jours où la file compte moins de cartes que le plafond, après les 2 places réservées et les cartes échues,
     **avant** les nouvelles positions au-delà des 2 réservées. Sinon, avec plus de 400 positions jamais présentées et jusqu'à
     10 par jour, une carte mise de côté ne reviendrait presque jamais. Ordre : même rang (motifs de l'objectif, « Lis la
     menace », le reste), puis la plus récemment mise de côté, puis la plus récemment due ;
   - fin de la mise de côté : toute écriture qui change l'échéance d'une carte efface `dormantAt` (crochet Dexie,
     `src/db.ts`), y compris « Passer » et l'examen raté ; une marque restée sur une carte révisée par une version
     précédente est effacée au passage suivant ;
   - « sans limite » : toutes les cartes, comme avant (les cartes mises de côté après les échues) ;
   - le drill d'une ouverture reste sans plafond et inchangé ; les cartes des ouvertures archivées sont marquées comme les
     autres mais restent hors de la file, comme avant ;
   - **non réalisé** (hors périmètre de P2-17) : réactivation quand le motif réapparaît en partie, bouton « réactiver ».

   **Modifié en P2-19 (D-020)** : seules les cartes déjà tentées sont mises de côté (une gaffe jamais tentée, une position
   apprise en leçon ou une nouvelle position ne le sont jamais) ; les cartes mises de côté reviennent après les nouvelles du
   jour (3 au plus), et non plus avant les positions nouvelles au-delà des places réservées.
4. FSRS, s'il est adopté : `step` et `due` du moteur actuel restent écrits en parallèle pendant une période de transition
   (hypothèse : deux mois), pour pouvoir revenir sans perte.

## 6. Indicateurs rendus possibles

Notation : « tentative du jour » comme au § 2.2. « Notée » : tentative qui a un champ `hints` (à partir du 28/11/2026).

| Indicateur | Formule | Observations minimales avant affichage | Données |
|---|---|---|---|
| Rappel à 7 jours | parmi les tentatives du jour notées dont la tentative précédente du même élément date de 7 à 29 jours : part des `ok && hints === 0` | 20 tentatives sur les 30 derniers jours | `attempts` |
| Rappel à 30 jours | idem, tentative précédente à 30 jours ou plus | 15 tentatives sur les 60 derniers jours | `attempts` |
| Réussite sans aide | parmi les tentatives du jour notées : part des `ok && hints === 0`, sur 14 jours, par type de carte | 30 tentatives | `attempts`. La courbe actuelle compte les tentatives sans `hints` comme sans indice (`src/lib/progressCurves.ts:22-26`) ; à aligner sur la décision n°3 |
| Transfert sur positions inédites | parmi les premières tentatives d'éléments jamais présentés, d'une notion déjà au niveau « réussi seul » : part des `ok && hints === 0` (nouvelles cartes menace, nouvelles positions de répertoire tirées en examen, `src/lib/exam.ts:12-14`) | 20 premières tentatives par famille de notions | `attempts`, date de création |
| Pièces données par partie | gaffes de motif `piece-en-prise` ou `menace-ignoree` par partie analysée non assistée (`src/lib/progressCurves.ts:14-19`), moyenne glissante sur 10 parties, Maia et Chess.com séparés | 5 parties par source | `games.analysis` |

Les rappels à 7 et 30 jours ne seront affichables que quelques semaines après la mise en place : il faut des tentatives notées
séparées d'au moins 7 et 30 jours (hypothèse : environ 3 et 8 semaines au rythme actuel).

## 7. Ce que le modèle permettra à la séance du jour

Sans la concevoir ici, le modèle fournit à la séance :
- une **priorité calculée** par notion, à partir de son niveau, de son urgence (retard, risque d'oubli) et des preuves récentes
  en partie (fautes du motif dans les dernières parties). La sécurité des pièces passe avant l'ouverture, selon le principe du
  projet ;
- une **raison affichable**, par exemple « tu as laissé 2 pièces en prise sur tes 5 dernières parties : 6 positions de ce type
  aujourd'hui » ;
- un **contenu mélangé** : des éléments de plusieurs notions dans la même série, plutôt que des blocs par type ;
- des **retraits** : un élément ancré ne revient plus que pour confirmation, ce qui libère des places sous le plafond ;
- le remplacement de la composition fixe en 5 étapes (`src/lib/dailyPlan.ts:75-87`) et du piège du jour en ordre fixe
  (`src/lib/dailyPlan.ts:92-96`).

## 8. Découpage en missions de réalisation

| N° | Mission | Ce que le joueur verra | Effort | Risque | Coordination Codex |
|---|---|---|---|---|---|
| M1 | Fonctions pures : note de chaque tentative du jour (réussi seul, avec aide, raté, aide non mesurée), niveaux d'élément et de notion, indicateurs du § 6 ; tests | les indicateurs dans le « Rapport pour Claude » (`src/lib/report/buildReport.ts`) | moyen | faible (lecture seule) | non |
| M2 | Ordre de la file : cartes devenues dues récemment d'abord, à rang de priorité égal (`src/lib/dailyPlan.ts:20-28`) | plus de réussites du premier coup (simulé : 29 % → 57 %) | petit | faible ; aucune donnée écrite | non |
| M3 | Mise de côté des cartes en retard de plus de 30 jours (`dormantAt`), réactivation si le motif réapparaît en partie, compteur « mises de côté » (mise de côté et compteur réalisés en P2-17, § 5.4) | une pile « en attente » qui redevient raisonnable (simulé : 664 → 83 avec M2 et M4) | moyen | moyen (champ écrit) ; export avant | oui : affichage du compteur et du bouton de réactivation |
| M4 | Dosage des cartes d'erreur créées par partie, selon la décision n°1 (`src/analysis.ts:131-138`) | moins de cartes nouvelles, d'abord sur la sécurité des pièces | petit | faible | non |
| M5 | Niveaux visibles : badge par élément et par notion dans les écrans existants | savoir ce qui est vu, réussi, retenu, ancré | moyen | faible | **oui** : présentation (Codex), calcul (M1) |
| M6 | Preuves en partie : positions de répertoire jouées juste, pièges évités ou subis (`src/lib/traps.ts:96-112`), niveau « appliqué en partie » des notions | « appliqué en partie » pour les ouvertures et les pièges | moyen | faible (calcul sans moteur) | oui pour l'affichage |
| M7 | Indicateurs dans Progrès : rappel à 7 et 30 jours, réussite sans aide, transfert, pièces données par partie | ses progrès réels, avec le nombre d'observations | moyen | faible | **oui** : écran Progrès (Codex), calcul (M1) |
| M8 | Évaluation de FSRS hors ligne sur l'historique réel exporté (script hors application, rapport, aucune dépendance ajoutée) | rien tant que la décision n'est pas prise | petit | nul | non |
| M9 | Séance du jour priorisée et expliquée (conception, puis réalisation) | une séance qui dit pourquoi | grand | moyen | **oui** : écran Aujourd'hui |
| M10 | Mesure des occasions d'un motif (menace calculée sur tous mes coups, § 3.2), en option | « appliqué en partie » plus juste pour les motifs | moyen | moyen (temps d'analyse) | non |

Ordre conseillé : M1, M2, M4, M3, puis M5 à M7 en parallèle avec Codex, puis M8 après deux à trois mois, et M9. Chacune
s'arrête sur des tests verts et apporte quelque chose seule.

## 9. Décisions à prendre par le propriétaire

1. **Faut-il créer moins de cartes après chaque partie ?**
   Recommandation : oui, les gaffes seulement, au plus 3 par partie, en commençant par la sécurité des pièces.
   - Oui : la pile grossit moins vite (simulé : −20 % au jour 90 avec moitié moins de cartes) ; les erreurs moins graves restent
     visibles dans la revue de partie, sans carte.
   - Non : toutes les erreurs restent travaillées, au prix d'une pile qui croît.
2. **Accepter qu'une carte en retard de plus de 30 jours soit mise de côté (pas supprimée) ?**
   Recommandation : oui.
   - Oui : une pile en attente d'environ 80 cartes au lieu de 450 à 660 (simulé) ; les cartes reviennent si la faute se
     reproduit en partie, ou d'un geste.
   - Non : la pile continue de croître, et les cartes les plus anciennes sont revues quand elles sont oubliées.
3. **Les réussites d'avant le 28/11 (indices non enregistrés) comptent-elles comme « réussi seul » ?**
   Recommandation : non, elles comptent comme « réussi, aide non mesurée ».
   - Non : des niveaux plus justes ; il faudra quelques semaines pour que « retenu » apparaisse.
   - Oui : des niveaux tout de suite plus hauts, mais certains reposent sur des réussites avec indice.
4. **Passer à FSRS maintenant, ou après mesure sur tes vraies données ?**
   Recommandation : après mesure (mission M8, dans deux à trois mois).
   - Après : aucune dépendance ajoutée maintenant ; décision fondée sur tes propres résultats.
   - Maintenant : environ 10 % de révisions en moins (simulé), mais moins de cartes bien sues avec les paramètres par défaut,
     et une dépendance de plus.
5. **Quand la pile est grande, l'ouverture doit-elle attendre ?**
   Recommandation : sécurité des pièces d'abord, mais 2 places par jour réservées aux nouvelles positions de répertoire.
   - Avec réserve : l'ouverture continue d'avancer un peu.
   - Sans réserve : comme aujourd'hui, aucune nouvelle position n'est présentée tant qu'il reste des cartes échues (simulé : 465
     positions jamais vues en 90 jours).

---

## Annexe A — Paramètres de la simulation

Script temporaire hors du dépôt (Node 22, ts-fsrs 5.4.2), 20 graines (1000 à 1019), horizon de 90 jours. Toutes les valeurs
ci-dessous sont des hypothèses, sauf mention d'un fichier.

| Paramètre | Valeur |
|---|---|
| Historique simulé avant le jour 0 | 75 jours, moteur actuel, 22 révisions par jour (le drill par ouverture n'a pas de plafond, `src/openings.ts:218-223`) |
| Plafond à partir du jour 0 | 15 par jour (`src/lib/dailyPlan.ts:9`) ; variantes 25, 30, 40 et 60 |
| Nouvelles positions de répertoire | 10 par jour au plus (`src/openings.ts:16`), après les cartes échues (`src/openings.ts:191`) ; 510 positions créées d'emblée |
| Arrivées par jour (loi de Poisson) | erreurs 3 ; menaces 0,9 (dues le jour même, `src/threatService.ts:53`) ; mats 0,12 ; pièges 0,12 (étape 1, J+3, `src/trapService.ts:29`) |
| Difficulté par type (uniforme) | drill 0,15–0,45 ; erreur 0,40–0,85 ; menace 0,40–0,80 ; mat 0,30–0,60 ; piège 0,20–0,50 |
| Probabilité de réussite | `p = f + (1 − f) × 2^(−Δ / h)`, plancher `f = 0,10 + 0,30 × (1 − difficulté)`, Δ en jours depuis la dernière révision |
| Demi-vie initiale | `h = 1 + 4 × (1 − difficulté)` jours |
| Résultat d'une révision | réussite du 1er coup avec la probabilité `p` ; sinon, pour les erreurs et les menaces, réussite avec 1 indice dans 35 % des cas ; sinon échec |
| Mise à jour de la demi-vie | 1er coup : `h × (1 + (1 − difficulté) × (1 + 3 × (1 − p)))` ; avec indice : `h × (1 + 0,5 × (1 − difficulté))` ; échec : `max(0,4 ; 0,4 × h)` |
| Moteur actuel | `src/lib/srs.ts:27-32` ; réussite avec 1 indice comptée comme réussie (`src/screens/ReviseMistake.tsx:57`) ; 1re présentation d'un drill → J+1 (`src/screens/Revise.tsx:136-137`) |
| Actuel prolongé | paliers 1, 3, 7, 14, 30, 60, 120, 240 jours, retrait après la réussite au dernier palier |
| FSRS | `generatorParameters({ request_retention: 0,9 ou 0,85, enable_fuzz: false, enable_short_term: false, maximum_interval: 365 })`, poids par défaut ; notes Good / Hard / Again (§ 4.2) ; reprise de l'historique au jour 0 (§ 4.3), tentatives d'avant le jour −1 sans indice enregistré |
| File | échues, triées par échéance puis création (variante : échéance la plus récente d'abord) ; la priorité par motif d'objectif (`src/lib/dailyPlan.ts:20-28`) n'est pas simulée |
| Mesures | « en attente » : échues non revues en fin de journée ; « cartes sues » : cartes présentées dont `p ≥ 0,8` au jour donné ; « demi-vie ≥ 30 j » : cartes dont `h ≥ 30` |

Pour reproduire : le script prend le nombre de graines, l'horizon et un objet JSON qui remplace des paramètres, par exemple
`node sim.mjs 20 90 '{"order":"newest","mistakeShare":0.5,"parkAfter":30}'` pour le scénario E. Scénarios : A (défaut),
B `{"order":"newest"}`, C `{"mistakeShare":0.5}`, D `{"order":"newest","mistakeShare":0.5}`, E (ci-dessus), F `{"cap":25}`,
sensibilité `{"floor":[0.05,0.15],"h0":[2,6]}`.

## Annexe B — Points non vérifiés

- Les simulations ne sont pas calées sur l'export réel du propriétaire : composition réelle des 820 cartes, taux de réussite,
  rythme des parties.
- La mesure des occasions d'un motif (§ 3.2) : coût d'analyse non mesuré.
- Le volume d'historique nécessaire pour ajuster FSRS (§ 4.5) est une estimation.
- Les seuils des niveaux de notion (§ 2.3) et les minimums d'observations (§ 6) sont des propositions, à valider à l'usage.
- La présence de finales de mat élémentaires dans les parties du propriétaire.
