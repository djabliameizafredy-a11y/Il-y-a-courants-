# Y A COURANT ?

Plateforme communautaire : savoir, quartier par quartier, s'il y a du courant et de l'eau.
Ce dépôt contient le **front-end** (Next.js App Router, TypeScript, Leaflet). Le backend (routes `/api`, Supabase) est fait par le propriétaire du projet.

## Démarrer

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

## Brancher le vrai backend

Dans `.env.local` : `NEXT_PUBLIC_API_MODE=live`. Les appels sont dans `src/lib/api.ts` (contrat de la section 13 du dossier) :

| Fonction | Route |
|---|---|
| `listZones` | `GET /api/zones` → `{ items: Zone[] }` |
| `vote` | `POST /api/reports` `{ zoneId, service, isAvailable }` → `{ zone }` |
| `listPosts` | `GET /api/posts?cursor&limit` → `{ items, nextCursor }` (fil sans fin) |
| `createPost` | `POST /api/posts` `{ kind, title, text, zoneId, image, contact }` → `Post` (`kind` : `news`, `ad`, `info`) |
| `likePost` | `POST /api/posts/:id/like` `{ like }` |
| `createZone` | `POST /api/zones` → `Zone` ou `409 { items: { zone, score, reason }[] }` ; `?force=1` pour confirmer « c'est un autre quartier » (proposition) |

L'identifiant anonyme part dans l'en-tête `X-Anonymous-Id`. Le calcul de l'état reste côté serveur ; `src/lib/status.ts` ne sert qu'au vote optimiste et au mode mock.

## Carte réelle

Leaflet, fond Plan (CARTO, données OpenStreetMap, clair/sombre) ou Satellite (Esri). Les cartes de quartier utilisent l'image de la carte autour des coordonnées du quartier (`src/lib/tiles.ts`). Fournisseur changeable via `.env`. Attribution affichée. Vérifier les conditions d'usage du fournisseur avant la montée en charge. La recherche de lieu utilise Nominatim (un appel par clic).

## Aperçus sans installation
`prototype/apercu.html` (design, carte stylisée) et `prototype/carte-reelle.html` (vraie carte Leaflet : à ouvrir avec Internet). Fichiers autonomes, à ouvrir dans le navigateur.

## Reste à faire
- Service worker pour une PWA installable complète (manifeste et icônes PNG 192/512 déjà faits).
- Hors ligne : dernières données connues (message déjà prévu, mise en cache à ajouter).
- Tests du calcul d'état, accessibilité (axe), traductions des textes restants dans `src/lib/fr.ts`.

Information communautaire, non vérifiée officiellement.

## Dépannage de la carte

1. Ouvre `prototype/test-carte.html` dans Chrome (avec Internet) : il teste Leaflet et chaque fond de carte, et dit ce qui bloque.
2. Si le fond principal ne répond pas, la carte bascule seule : Satellite (Esri), puis CARTO, puis OpenStreetMap. Si rien ne répond, un message s'affiche sur la carte.
3. Navigateur intégré (WhatsApp, Facebook…) : ouvrir dans Chrome.
4. Production : prévoir un fournisseur avec clé (MapTiler, `NEXT_PUBLIC_MAPTILER_KEY`) ; les serveurs de tuiles gratuits ont des limites d'usage, et OpenStreetMap refuse les requêtes sans en-tête Referer (cas d'un fichier ouvert hors hébergement).
5. Dans un aperçu qui bloque les ressources externes (ex. aperçus de code en ligne), aucun fond ne peut s'afficher : c'est la politique de sécurité de la page, pas la carte.

## Voir la carte tout de suite (sans installer Next.js)

Les fichiers de `prototype/` et de `docs/` sont autonomes. La carte réelle a besoin d'Internet et d'une vraie adresse (pas d'aperçu de code en ligne).

- **Termux (Android)** : `pkg install python`, puis dans le dossier du projet `python -m http.server 8000`, puis ouvrir `http://localhost:8000/docs/` dans Chrome.
- **GitHub Pages** : Settings, Pages, Source « Deploy from a branch », branche `main`, dossier `/docs`. L'adresse sera `https://<utilisateur>.github.io/<dépôt>/`.
- **Fichier local** : ouvrir `prototype/carte-reelle.html` avec Chrome. En cas de doute, ouvrir d'abord `prototype/test-carte.html`.

## Actualités, publicités, infos
- Le bouton **Publier** (à côté du titre) propose Actualité, Publicité ou Info. Une publicité demande au moins un numéro. « Voir plus » ouvre le détail avec **Appeler**, **WhatsApp** et **Copier le numéro**.
- Les contenus et numéros affichés sont des **exemples** (publicité solaire : `public/pub-solaire.jpg`), marqués comme tels.
- Côté backend à prévoir : envoi des photos vers un stockage (ne transmettre que l'URL), limitation du nombre de publications par personne, masquage / signalement, vérification des numéros. Sans compte, une publicité n'est jamais « vérifiée » : l'app le dit dans le détail.

## Voir la vraie carte sur un téléphone (sans installer Next.js)
La page publiée dans l'aperçu Claude bloque les ressources externes : aucun fond de carte ne peut s'y afficher. Pour voir la vraie carte :
1. Ouvre `prototype/carte-reelle.html` **avec Chrome** (pas dans la visionneuse de WhatsApp, Drive ou Claude), avec Internet.
2. Ou, avec Termux : `pkg install python`, puis `cd ~/storage/downloads && python -m http.server 8080`, puis dans Chrome `http://localhost:8080/carte-reelle.html`. (Un vrai « http » envoie l'en-tête Referer que demande OpenStreetMap ; un fichier local ne l'envoie pas, la carte bascule alors sur CARTO.)
3. En cas de doute : `prototype/test-carte.html` dit exactement ce qui bloque.

## Écran d'introduction
Séquence : dévoilement flou du logo au centre (0 à 1,5 s, `cubic-bezier(.16,1,.3,1)`), glissement vers le coin haut gauche à 1,65 s (0,95 s, `cubic-bezier(.22,1,.36,1)`, 170 px vers 46 px, coins 28 px vers 12 px), nom de l'app en fondu latéral, interface en fondu ascendant à 2,1 s. Désactivée si l'utilisateur réduit les animations. Code : `Splash` dans `src/components/ui.tsx`, styles `.splash` dans `globals.css`.


## Carte intégrée à l'app
- Plan (OpenStreetMap, CARTO en secours, MapTiler avec clé) et Satellite (Esri), dans l'app : aucun lien vers une carte externe.
- « Agrandir » : la carte prend toute la page ; « Réduire » ou Échap : taille normale.
- Contours de quartier **calculés** (`src/lib/geo.ts`, cellules de Voronoï limitées à 1,2 km, 2,5 km pour une ville seule) avec périmètre et superficie estimés. Ce ne sont pas des limites administratives : à remplacer par les données officielles quand elles existent.
- Quartiers et villes d'exemple (Lomé, Aného, Tsévié, Kpalimé, Atakpamé, Sokodé, Kara, Dapaong) : coordonnées approximatives, à vérifier.
- La carte a besoin d'Internet. Elle ne s'affiche pas dans l'aperçu intégré à Claude (ressources externes bloquées).
