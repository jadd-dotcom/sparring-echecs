# Sparring Échecs — Système de design

## Fondations

La base Ardoise utilise IBM Plex Sans pour le texte et les commandes. Source Serif 4 est utilisée pour les titres d’Aujourd’hui et d’Entraînement (`.sobre-title`) et pour le classement Rapid. Les deux polices sont fournies localement sous licence SIL OFL 1.1. Les fonds, surfaces, encres et accents proviennent des variables de thème de `src/index.css`. La présentation Sobre emploie des aplats opaques, des liserés d’un pixel et un repère d’accent pour la sélection. [Choix Ardoise](p2-10/VALIDATION.md) · [Maquettes Sobre](p2-11/SYNTHESE.md)

Les actions et entrées de menu mesurent au moins 44 × 44 px. Les états actifs associent un fond et un repère visible à une indication accessible. Le texte courant de la présentation vise au moins 4,5:1. Accent et encre du bouton principal restent liés par les variables `--primary-fill` et `--primary-ink`.

## Panneau

Le panneau Sobre `.today-panel` structure un bloc d’Aujourd’hui. Il utilise `--surface`, le liseré `--sobre-line` et un rayon de 12 px. Un en-tête court nomme le contenu. Les panneaux s’empilent sur téléphone, la reprise occupe toute la largeur en portrait iPad, et les trois panneaux se partagent une rangée en paysage large. En paysage, les panneaux s’alignent en haut à leur hauteur de contenu. L’objectif reçoit la colonne la plus large pour donner de la place à la règle et aux pastilles.

La séance dispose de son propre panneau. Chaque ligne associe une icône à un libellé et à sa durée. Une coche accompagne l’icône quand l’étape est terminée. Le trait d’accent et le fond `--sobre-active` signalent l’étape suivante.

## Carte

La carte **Prochaine étape** montre le libellé et le détail déjà fournis par la séance. Le bouton Continuer garde le nom de l’étape dans son nom accessible. La carte **Objectif en cours** réutilise `GoalCard compact` et garde la règle, les pastilles de parties et les informations de maîtrise.

**Ma progression** affiche le classement Chess.com Rapid, sa date, les six paliers et l’évolution avec l’âge réel de la partie de comparaison lorsqu’elle existe. Sans partie Rapid, la carte donne accès aux réglages d’import et présente les paliers neutres. Sous 500, elle donne les points restants sans barre. Entre deux paliers, la barre utilise la valeur du contrat. À partir de 1 800, elle signale que tous les paliers sont atteints. Le prochain palier est marqué d’un losange creux et chaque palier atteint d’un cercle plein coché. Leurs états restent lisibles par les lecteurs d’écran. L’en-tête nomme séparément le « Niveau interne ». [Contrat Rapid](../technical/CONTRACTS.md#classement-chesscom-rapid-et-paliers-p2-13)

En **Entraînement**, la tuile est un bouton entier avec un liseré d’un pixel, une icône encadrée comme dans la séance, un titre, un sous-titre et un chevron. La grille utilise deux colonnes à partir de 700 px. En dessous, les tuiles s’empilent. Le sous-titre revient à la ligne selon la place et la tuile s’agrandit si besoin. La tuile Révision garde les nombres du jour, à réviser ensuite, en réserve et mis de côté dans le texte fourni par l’écran.

En **Partie**, les lignes des joueurs, l’historique des coups et les commandes reçoivent un liseré intérieur sur les surfaces Ardoise. Le coup sélectionné utilise `--accent` et `--accent-ink`. Le texte du trait reprend l’accent. Les coups et leurs commandes de navigation offrent des cibles d’au moins 44 × 44 px. Abandonner utilise les couleurs de danger et reste soumis à confirmation. Sur iPad portrait, le chargement et les retours utilisent l’espace libre à droite du retour « Jouer ». En paysage, ils restent sous les commandes.

## Entrée de menu

`TabBar` conserve les cinq destinations et leurs icônes. Les pastilles d’origine gardent leurs nombres, leur géométrie et leurs couleurs. L’entrée active utilise `aria-current="page"`, un fond teinté et un trait d’accent intérieur. Réglages est en bas du rail latéral ou dans l’en-tête d’Aujourd’hui en portrait.

Le menu reste en bas en portrait. En paysage à partir de 600 px, la page réserve une colonne à gauche. Le rail compact garde les icônes et les noms accessibles, et affiche les libellés à partir de 920 px. Le rail large mesure 185 px. La réserve de contenu et les marges système évitent le recouvrement des commandes. Les écrans immersifs, dont Partie et Révision, restent sur le mode sans barre d’onglets de l’application.

## Vérification

Vérifier la disposition avec les deux thèmes, les paliers Rapid aux limites, les sous-titres longs dans les tuiles, la présence de texte long dans l’objectif et l’accès au dernier contenu dans chaque orientation. La Partie garde les mesures de référence de P2-10. [Validation de P2-14](p2-14/VALIDATION.md) · [Validation de P2-18](p2-18/VALIDATION.md) · [Validation de P2-20](p2-20/VALIDATION.md)
