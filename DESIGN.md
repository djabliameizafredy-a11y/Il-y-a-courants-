# DESIGN.md — Y A COURANT ?

Référence unique du design pour les développeurs et les agents de code. Ne pas s'en écarter sans accord.

## Principes
- Mobile first, adaptatif (2 colonnes dès 720 px). Léger, utilisable à une main.
- Une question par écran. Peu de texte par quartier.
- Électricité en grand, eau en discret. Jamais fusionnées.
- La couleur n'est JAMAIS le seul porteur d'information : chaque état a un mot (voir `src/lib/fr.ts`).
- Pas d'icône seule pour électricité/eau. Navigation toujours avec libellé.
- Nombres de personnes par réponse. Pas de pourcentages, pas de barres de progression.
- Information communautaire, jamais présentée comme vérifiée.

## Look : liquid glass blanc
- Mode clair par défaut, fond crème `#fffcf5`. Mode sombre : noir `#0a0a0a` avec grain.
- Verre (`.glass`) : flou 16 px, bord en dégradé, reflet intérieur. Repli opaque sans `backdrop-filter`.
- Cartes de quartier : fond teinté selon l'état (`--t-ok / --t-no / --t-mid / --t-unk`), nom géant estompé (décoratif, `aria-hidden`), pastilles en verre.
- Boutons d'action : pilule encre (`--btn`). Oui/Non : verre, actif = plein.
- Navigation : pilule flottante en verre, 4 onglets libellés, actif plein.
- Police : Inter. Corps 14 px, titres 17–23 px.

## Mouvement
- Courbe `--ease: cubic-bezier(.16,1,.3,1)`. Apparition échelonnée (`--d` × 70 ms), transform + opacity uniquement.
- `prefers-reduced-motion` : toutes les animations coupées.

## Accessibilité
- Zones tactiles ≥ 44 px, focus visible, contraste AA, libellés contextualisés (« Électricité à Agoè : Oui, 98 personnes »), confirmation annoncée (`role=status`).

## Carte
- Leaflet + tuiles configurables (`.env`). Marqueurs = pastille avec symbole (✓ ✕ ? –) + nom. La carte reste une section séparée, jamais l'interface principale.

## Mise à jour : accueil, carte, interactions
- Logo : `public/logo.png` (icônes PWA 192/512 et image de partage `og.png` générées depuis le même fichier).
- Accueil : carte « Vote rapide » en haut (fond `aerial.jpg` : électricité à gauche, eau à droite), choix de « Mon quartier », Oui/Non pour l'électricité et pour l'eau. Sans quartier choisi, les boutons sont grisés ET la raison est écrite.
- Carte de quartier : fond = vue de la carte du quartier, voile progressif (dégradé en plusieurs paliers), verre derrière Oui/Non.
- Page Carte : panneau (service + stats 2×2) puis carte Plan/Satellite, zones d'influence colorées, cartes de verre Électricité/Eau pour le quartier touché, bouton de position rond.
- Interactions : spinner puis coche au vote, rebond, secousse si erreur, « Copié ✓ », menu « + » en verre dépoli, interrupteurs à rebond, surbrillance de la barre du bas qui glisse et s'étire, détail qui « grandit ».
- Règles : textes ≥ 12 px, boutons sur une seule ligne, ombres teintées de la couleur d'état, neutres d'une seule teinte, hauteurs en `svh`, rien ne défile en largeur, anneau de focus conservé.

## Mise à jour : accueil et actualités
- Accueil : la carte du **courant** est mise en valeur (grande, teintée selon l'état, boutons hauts, choix de « Mon quartier » + « Voir »). Le vote pour l'**eau** est une carte **à part** (bord pointillé, plus petite). Plus de carte à fond d'image pour le vote.
- « Voir » : fenêtre avec aperçu de la zone sur la carte (zone d'influence + repère) et les stats électricité/eau, puis « Ouvrir la fiche » ou « Voir sur la carte ».
- Actualités : fil sans fin façon Instagram (en-tête, image 4:5 ou texte en grand, j'aime, partager, « Voir plus »). Type affiché en toutes lettres (Actualité, Publicité, Info).
- Plan de la carte : OpenStreetMap d'abord, puis CARTO ; clé MapTiler facultative dans Paramètres ; plan OSM inversé par CSS en mode sombre.

## Mise à jour : image du vote, cartes de quartier, fluidité
- L'image « électricité à gauche, eau à droite » reste derrière la carte d'information du vote (haut de l'accueil). Le courant y est en valeur (grand, bord de la couleur d'état) ; l'eau est un panneau à part (bord pointillé).
- Les cartes de quartier (celles avec Oui/Non) n'ont **pas** d'image derrière : fond clair teinté selon l'état.
- Aucune fausse carte : l'aperçu publié montre une grille neutre, la vraie carte n'existe que dans `carte-reelle.html` et dans le projet.
- Marges d'écran 1,5 rem ; logo d'en-tête 46 px à `top: 1.15rem; left: 1.5rem`.
- Douceur : défilement lent, courbes `--ease`, ombres adoucies, changement de thème en fondu, apparition douce des pages, retour tactile sur les boutons.
