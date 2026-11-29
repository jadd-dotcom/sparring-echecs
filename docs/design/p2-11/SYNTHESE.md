# P2-11 — Deux présentations jeu vidéo sur Ardoise

Les deux variantes partagent les mêmes écrans et les mêmes informations. Elles reprennent la palette Ardoise sombre, IBM Plex Sans pour l’interface et Relief pour les pièces, conformément à D-018. Source Serif 4 apporte des empattements aux titres d’Aujourd’hui et d’Entraînement ainsi qu’au chiffre Rapid. Les polices sont lues dans les fichiers WOFF2 locaux déjà présents au dépôt, sous SIL OFL. Les commandes restent statiques dans ces maquettes.

Les deux images transmises servent de références de présentation. Le visuel d’académie inspire le menu encadré, l’entrée active éclairée et les trois cartes de tête d’Aujourd’hui. La vue ChessTraining inspire la grille régulière de panneaux sombres et la séparation visuelle entre navigation et contenu. Les cinq entrées de Sparring Échecs et les données documentées ci-dessous définissent le contenu.

[Ouvrir les maquettes](maquettes/index.html) depuis un dossier local du dépôt. L’index permet aussi d’ouvrir chaque écran en **prononcée sans flou**. Les deux orientations se déduisent de la taille de la fenêtre.

| Variante | Habillage | Avantage | Risque à vérifier sur iPad | Coût |
|---|---|---|---|---|
| **Sobre** | Menu et panneaux mats encadrés, liserés fins, trait cyan sur l’onglet actif, pictogrammes dans des cadres. Titres à empattements d’environ 52 à 57 px selon le format. | La prochaine étape et la navigation prennent du relief. Le plateau garde la priorité quand on joue. | Les panneaux couvrent une grande surface en portrait. Vérifier leur lisibilité à faible luminosité. | Moyen |
| **Prononcée** | Titre plus grand et plus dense, relief des panneaux par un dégradé contenu, lueurs statiques sur l’onglet actif et l’action de reprise. En Partie, le halo reste à l’intérieur des panneaux. | La référence aux menus de jeu se voit davantage dès l’ouverture. | Les contours répétés d’Entraînement peuvent attirer autant l’œil que les titres. Vérifier le coût du rendu sur l’iPad cible. | Grand |

**Recommandation.** Choisir **Sobre** pour la première mise en œuvre. Le menu latéral, les icônes et les empattements donnent le caractère recherché dès l’ouverture. Le contraste et l’éclat des commandes suffisent pour guider le regard dans la séance et laissent la position dominer en Partie. La version prononcée sans flou garde le titre affirmé et le liseré plus clair en limitant le travail de rendu.

## Captures

| Variante | Écran | Portrait 820 × 1180 | Paysage 1180 × 820 |
|---|---|---|---|
| Sobre | Aujourd’hui | [PNG](captures/sobre-aujourdhui-portrait.png) | [PNG](captures/sobre-aujourdhui-paysage.png) |
| Sobre | Entraînement | [PNG](captures/sobre-entrainement-portrait.png) | [PNG](captures/sobre-entrainement-paysage.png) |
| Sobre | Partie | [PNG](captures/sobre-partie-portrait.png) | [PNG](captures/sobre-partie-paysage.png) |
| Prononcée | Aujourd’hui | [PNG](captures/prononcee-aujourdhui-portrait.png) | [PNG](captures/prononcee-aujourdhui-paysage.png) |
| Prononcée | Entraînement | [PNG](captures/prononcee-entrainement-portrait.png) | [PNG](captures/prononcee-entrainement-paysage.png) |
| Prononcée | Partie | [PNG](captures/prononcee-partie-portrait.png) | [PNG](captures/prononcee-partie-paysage.png) |

Aujourd’hui et Entraînement conservent leurs cinq entrées de navigation. En paysage, le menu est un panneau séparé du fond, avec Réglages à sa base. En portrait, les destinations restent en bas et Réglages en haut. Aujourd’hui présente la prochaine étape, l’objectif et le classement Rapid au-dessus du plan de séance. La reprise occupe toute la largeur en portrait. La pastille de Jouer illustre le cas d’une partie en cours avec la couleur, les dimensions et la police de la pastille actuelle. En Partie, l’application masque déjà la barre globale. Les maquettes conservent ce comportement et le retour « Jouer » dans les deux orientations. À 1180 × 820, la colonne de 210 px réservée au menu ne pourrait cohabiter avec les rectangles actuels de l’échiquier et du panneau droit. [Montage actuel de TabBar](../../../src/App.tsx) · [Référence de la Partie](../p2-10/VALIDATION.md#mesures-sur-le-build-de-production-local)

## Données affichées

| Élément visible | Donnée déjà disponible / source | Travail éventuel pour Claude Code |
|---|---|---|
| Nom Sparring Échecs, Réglages, cinq destinations et entrée active | Nom et accès Réglages dans `Home.tsx`. Libellés, onglet actif et parent dans `nav.ts`. Les icônes reprennent Lucide. Le lien « Jouer » de la maquette mène directement à l’aperçu Partie. | Aucun. En production, réutiliser les routes existantes. |
| Pastilles de notification | `TabBar.tsx` calcule les étapes restantes, la présence d’une partie, la file d’entraînement et les messages d’objectif. Le `1` de Jouer correspond au cas d’une partie en cours, seul compte représenté. | Aucun. Les autres totaux restent alimentés par `TabBar` au moment de l’affichage réel. |
| « Prochaine étape », action Continuer, « Ta séance du jour », cinq étapes, 3, 4, 5, 10 et 15 min, 37 min au programme | `sessionSteps()` fournit l’ordre, les libellés et les durées. 37 est la somme des cinq durées. `loadToday()` et `nextStep()` fournissent l’état réel et l’action suivante. L’échauffement éclairé illustre la première étape, sans indiquer de progression personnelle. | Aucun. Reprendre `TodayData`. |
| Courtes descriptions de la séance et icônes | Reformulations des consignes et destinations de `Home.tsx` et `dailyPlan.ts`. Une icône correspond à chaque étape. Les nombres de cartes et positions de la séance dépendent des files locales et sont omis des captures. | Aucun. |
| « Ne rien donner » et conseil | Nom et règle du premier objectif dans `GOALS`, affichés comme conseil de catalogue. `GoalCard` affiche l’objectif actif et les données calculées dans l’application. Aucun état de maîtrise personnel n’est représenté. | Aucun. Réutiliser `GoalCard` pour l’état actif. |
| Classement Rapid · 490 | Repère publié dans l’audit UX du 28/11/2026. Dans l’application, `Progress.tsx` lit les parties IndexedDB et `rapidRatingCurve()` filtre les parties Chess.com Rapid. Le point le plus récent a pour valeur `ext.me.rating` et date `game.date`. Le nombre montré est le repère de l’audit. | Pour Aujourd’hui, exposer le dernier point avec sa date, ou un état sans valeur lorsque aucune partie Rapid compatible n’a été importée. Réutiliser le sélecteur actuel. Aucun historique supplémentaire ni changement de schéma. |
| Paliers 500, 800, 1 000, 1 200, 1 500, 1 800 et prochain palier 500 dans les captures | Les six seuils proviennent de la mission. Avec le repère sourcé de 490, le premier seuil supérieur est 500. La ligne présente l’ordre des seuils, avec des espacements égaux. | En production, comparer le dernier classement importé aux seuils. Si aucune donnée n’est importée, afficher les paliers sans surlignage. Si tous sont atteints, afficher le dernier palier atteint. Aucun nouvel indicateur à stocker. |
| Entraînement et ses huit accès | Libellés et destinations de `Training.tsx`. Les sous-titres résument le contenu réel. Les nombres de cartes, pièges maîtrisés et chapitres à revoir sont disponibles via les mêmes services et omis de la maquette faute de valeur personnelle vérifiée. | Aucun. |
| Partie · Londres en défense, non comptée, trait, plateau et liste des coups | Le nom vient du répertoire `london-def`. La position suit le préfixe réel de `linePlans.ts` `d4 d5 Nf3 c6 Bf4 Nf6 e3 Bf5 c4`. Le trait et les cases du dernier coup sont déduits de ces coups légaux. C’est une position de répertoire, sans affirmation sur les parties du propriétaire. | Aucun. `Play` alimente `Board` et `MoveNav`. |
| Partie · 900 pour Toi et 950 pour Maia | Valeurs de démarrage du système interne `RATING_START = 900` et `botRating(900)` qui applique `BOT_OFFSET = 50`, montrées dans le seul écran de partie. En partie réelle, les deux valeurs viennent de `current`. | Aucun. |
| Partie · retour, flèches, aide, actions, règle des 5 premiers coups | `nav.ts`, `MoveNav.tsx` et `Play.tsx`. `CANCEL_MAX_MY_MOVES` vaut 5 et reste applicable au camp Noir avec quatre coups joués dans le préfixe. | Aucun. |

La future carte indiquera « Dernière partie Rapid importée » et sa date. Ce chiffre suit le rythme des imports. Le 490 de l’audit sert uniquement à représenter le design avec un repère réel et sourcé. [Audit UX](../UX-AUDIT.md) · [Sélecteur Rapid](../../../src/lib/progressCurves.ts) · [Import Chess.com](../../../src/lib/chesscom.ts)

## Mise en œuvre proposée

| Ordre | Écran | Composants concernés | Points à valider |
|---|---|---|---|
| 1 | Aujourd’hui | `App`, `TabBar`, `Home`, `GoalCard`, styles partagés et police de titre. Carte Rapid alimentée par le sélecteur de `Progress`. | Menu bas ou latéral, état actif et pastilles. Action Continuer sauvegardée au même endroit sémantique. État sans partie Rapid importée et chute du classement sous un palier. |
| 2 | Entraînement | `Training`, cartes `NavCard` et styles communs. | Huit accès et sous-titres longs. Cibles, zones sûres iPad et données dynamiques, portrait puis paysage. |
| 3 | Partie | Habillage dans `Play` et `MoveNav`. `Board` reste le composant de référence pour le plateau. | Comparer les rectangles et l’ordre des commandes avec P2-10 en partie comptée, non comptée, en navigation historique et avec aide affichée. Garder 788 px en portrait et 740 px en paysage. |

Les couleurs et espacements s’appuient sur la base déjà intégrée. La version sobre demande surtout une composition commune et une nouvelle orientation du menu. La version prononcée ajoute les états lumineux et une passe de contrôle du rendu et du texte agrandi.

## Effets et coût de rendu sur iPad

| Effet | Sobre | Prononcée | Coût attendu sur iPad |
|---|---|---|---|
| Liserés, trait actif, fonds opaques | Oui | Oui, liserés plus clairs | Faible. Formes simples peintes localement. |
| Dégradé dans un panneau | Non | Oui, fixe, sur quelques surfaces | Faible à modéré selon la surface. |
| Lueurs et ombres floues | Ombre dure de 2 px | Lueurs statiques peu étendues autour des cartes et de l’action. Lueur intérieure en Partie. | Modéré. Le coût augmente avec le rayon et la surface repeinte. Chercher les ralentissements lors du défilement et des coups. |
| Flou d’arrière-plan | Aucun | Aucun | Un filtre sur l’arrière-plan exige de recalculer les pixels sous le panneau lors du défilement. Les deux variantes évitent ce coût. |
| Animations décoratives | Aucune | Aucune | Aucun travail de rendu continu ajouté. Les interactions de jeu existantes gardent leur propre comportement. |

**Prononcée sans flou** remplace le dégradé, les ombres floues et le halo de titre par des aplats, des liserés et une ombre dure. Cette déclinaison est accessible sur les trois écrans. Les maquettes utilisent **0 octet de motif décoratif**. Les pièces sont les SVG Relief déjà présents dans le dépôt. [Licences des pièces](../../../public/pieces/LICENCES.txt) · [Licence Lucide](maquettes/LICENCE-LUCIDE.txt) · [OFL IBM Plex Sans](../../../src/assets/fonts/ibm-plex-sans-OFL.txt) · [OFL Source Serif 4](../p2-09/maquettes/polices/source-serif-4-OFL.txt)

## Vérification et limites

Captures et mesures faites dans Chromium avec Playwright, à un pixel d’image par pixel CSS. Les 12 PNG ont les dimensions exactes annoncées. Les polices et les pièces se chargent depuis le dépôt avec toutes les requêtes externes bloquées. Les ratios sont les minima sur les éléments échantillonnés et, lorsqu’un panneau est dégradé, sur ses couleurs extrêmes. Le seuil texte AA est 4,5:1.

| Contraste mesuré | Sobre | Prononcée | Prononcée sans flou |
|---|---:|---:|---:|
| Texte principal | 10,40:1 | 10,40:1 | 10,40:1 |
| Texte secondaire | 5,99:1 | 5,99:1 | 5,99:1 |
| Bouton principal | 10,38:1 | 10,38:1 | 10,38:1 |
| Bouton secondaire | 9,34:1 | 9,34:1 | 9,34:1 |
| Bouton dangereux | 10,03:1 | 10,03:1 | 10,03:1 |
| Entrée active et repères accentués | 7,67:1 | 7,67:1 | 7,67:1 |
| Coordonnée la moins contrastée de la position | 5,19:1 | 5,19:1 | 5,19:1 |
| Pastille de notification | 5,26:1 | 5,26:1 | 5,26:1 |

| Partie | Rectangle du plateau dans les deux variantes | Navigation |
|---|---|---|
| Portrait | x 16, y 125,48, 788 × 788 px | Retour « Jouer ». Coups et flèches autour du plateau. |
| Paysage | x 32, y 70, 740 × 740 px | Retour « Jouer ». Historique défilant et commandes à droite. |

La plus petite cible des maquettes mesure **44 × 44 px**. Les rectangles des joueurs, de l’historique, de l’assistance et des actions concordent avec le relevé P2-10 pour la partie à thème montrée, dans les deux orientations. Le dernier classement importé du propriétaire, Safari et la PWA installée, VoiceOver, le texte agrandi et le coût réel des effets sur iPad restent non vérifiés.
