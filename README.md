# Dashboard Activités

Monorepo Nx qui réunit les tableaux de bord Parapente et Karting avec une API FastAPI commune. Les interfaces gardent chacune leur thème et leur port local.

## Démarrage local

1. Initialiser l’environnement local :

   ```bash
   scripts/bootstrap-local.sh
   ```

   Parapente monte directement `/home/capic/docker-data/dashboard-parapente/db` et `/media/nas/DS211_Synology_2/parapente`, comme le projet historique. Les réglages `PARAPENTE_DB_HOST_DIR` et `PARAPENTE_MEDIA_HOST_DIR` permettent de changer ces chemins. L’API utilise donc la base originale, et ses écritures et migrations s’appliquent à cette base.

   L’API ne crée ni ne réinitialise de compte Parapente au démarrage; les utilisateurs restent ceux de la base historique.

   Karting monte directement `/home/capic/docker-data/dashboard-karting/db`, comme le projet historique. Le réglage `KARTING_DATABASE_DIR` permet de changer ce chemin. L’API utilise donc la base originale, et ses écritures et migrations s’appliquent à cette base.

   Les médias Karting, ses vidéos et Redis restent sous `.local/dashboard-activites`.

   Pour créer un bac à sable isolé Parapente, importer les données avec `scripts/import-local-data.sh`, puis définir `PARAPENTE_DB_HOST_DIR` et `PARAPENTE_MEDIA_HOST_DIR` vers les dossiers importés dans `.local/dashboard-activites/parapente` avant de lancer Docker Compose.

   Le fichier `.env` généré est ignoré par Git. Les valeurs d’accès restent dedans.

2. Lancer les services :

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.build.yml up -d --build
   ```

   - Parapente : <http://localhost:15173>
   - Karting : <http://localhost:15174>
   - API commune : <http://localhost:18000/health>

Les deux frontends partagent les routes d’authentification `/api/auth/*`. Les autres routes passent sous `/api/parapente/api/*` ou `/api/karting/api/*`. Les bases Parapente et Karting restent dans leurs dossiers historiques; les médias Karting, les vidéos et Redis utilisent `ACTIVITES_DATA_ROOT`. Redis utilise des bases logiques et des noms de files distincts.

Le bootstrap configure une clé météo locale factice pour permettre au service de démarrer. Les appels météo réels nécessitent une valeur valide de `BACKEND_WEATHERAPI_KEY` dans `.env`.

Pour le développement avec Nx, installer les dépendances JavaScript et Python, puis lancer `pnpm dev` :

```bash
corepack pnpm install --frozen-lockfile
python3 -m venv .venv
.venv/bin/pip install -r apps/backend/requirements.txt -r apps/backend/karting/requirements.txt
pnpm dev
```

Avec Nx, les ports Vite par défaut sont 5173 et 5174. Dans Compose local, les ports hôtes sont 15173 et 15174 pour éviter les services déjà présents sur cette machine. Les fonctions Karting qui utilisent les files de rendu nécessitent Redis (`docker compose up -d redis`).

## CI et livraisons

- La CI Nx conserve les vérifications frontend, backend et E2E ; le build des images API et frontend est un check requis par Mergify.
- Chromatic utilise le projet existant et couvre les histoires parapente ainsi qu’une histoire partagée qui montre les deux thèmes et le composant d’instrument Karting.
- Renovate garde les règles Mergify : patches et mineures validés automatiquement, mises à jour majeures soumises à revue.
- Une poussée sur `main` publie les images GHCR puis met à jour uniquement la stack Portainer `dashboard-activites` sur l’endpoint 2. Le workflow refuse de continuer si l’identifiant de stack manque ou pointe vers un autre nom.
- Le staging de PR est désactivé. Les domaines et stacks existants restent indépendants.

Avant d’activer le déploiement GitHub, créer la stack Portainer dédiée à partir de `docker-compose.yml`, avec les variables d’environnement décrites dans `.env.example`. En production, renseigner une vraie clé WeatherAPI, un jeton de métriques aléatoire et les identifiants Karting. Pour une base Parapente vide uniquement, renseigner aussi `PARAPENTE_ADMIN_EMAIL` et `PARAPENTE_ADMIN_PASSWORD`; les laisser vides pour préserver les comptes d’une base existante. Configurer ensuite le secret `PORTAINER_API_KEY`, la variable `ACTIVITES_PORTAINER_STACK_ID`, ainsi que `CHROMATIC_PROJECT_TOKEN` et `VITE_CESIUM_ION_TOKEN` dans le nouveau dépôt GitHub. Garder `ACTIVITES_DATA_ROOT` sur un répertoire propre à cette stack.

Le fichier `docker-compose.yml` est celui utilisé par Portainer et référence les images publiées. Pour construire les images sur cette machine, le fichier complémentaire `docker-compose.build.yml` ajoute les directives `build`.

Les configurations historiques sont archivées sous `docs/legacy-parapente/` et `docs/legacy-karting/` pour référence. Elles ne sont pas utilisées par les workflows de ce monorepo.
