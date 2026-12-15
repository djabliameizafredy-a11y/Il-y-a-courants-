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
