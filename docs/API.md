# API REST — ASN Admin

Endpoints JSON sous `/api`, organisés en contrôleurs :

```
src/app/api/**/route.js                     → route handlers (une ligne par méthode)
src/server/controllers/auth-controller.js   → connexion / session
src/server/controllers/incidents-controller.js → gestion des incidents
src/server/controllers/reports-controller.js  → rapports de contrôle
src/server/controllers/client-controller.js   → application mobile des clients (alertes)
src/server/services/incidents.js            → logique métier (partagée avec l'interface)
src/server/services/reports.js              → logique métier des rapports
src/server/services/photos.js               → envoi / suppression de photos
src/server/auth.js                          → authentification cookie ou jeton Bearer
src/server/client-auth.js                   → authentification des comptes clients (Bearer)
src/server/http.js                          → erreurs, lecture du corps, validation
```

## Authentification

Deux modes, au choix du client :

- **Jeton Bearer** (application mobile, client externe) : `POST /api/auth/login`
  renvoie `access_token` et `refresh_token`. Envoyer ensuite
  `Authorization: Bearer <access_token>`. Le jeton expire (≈ 1 h) :
  le renouveler avec `POST /api/auth/refresh`.
- **Cookie de session** (navigateur sur le même domaine) : la connexion pose
  aussi le cookie habituel. Les écritures venant d'une autre origine sont refusées (403).

Le RLS Supabase s'applique dans les deux cas : l'API ne voit que ce que le
rôle de l'utilisateur permet. Incidents : rôles `admin` et `operations`.

| Méthode | Chemin | Corps | Réponse |
|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | `200 { user, session }` |
| POST | `/api/auth/refresh` | `{ refresh_token }` | `200 { user, session }` |
| POST | `/api/auth/logout` | — | `204` |
| GET | `/api/auth/me` | — | `200 { user }` |

## Incidents

| Méthode | Chemin | Description |
|---|---|---|
| GET | `/api/incidents` | Liste paginée (20 par page) |
| POST | `/api/incidents` | Création → `201` |
| GET | `/api/incidents/:id` | Détail + historique des statuts + photos (URL signées 1 h) |
| PUT | `/api/incidents/:id` | Remplace tous les champs |
| PATCH | `/api/incidents/:id` | Modifie seulement les champs envoyés |
| POST | `/api/incidents/:id/status` | `{ status, comment? }` |
| POST | `/api/incidents/:id/photos` | Ajout de photos (multipart, champ `photos`) |
| DELETE | `/api/incidents/:id/photos` | `{ path }` → `204` |

Il n'y a pas de suppression d'incident (la base ne l'autorise pas) :
on le clôture avec `status = "cloture"`.

**Filtres de la liste** : `q`, `page`, `sort` (`occurred_at`, `reference`,
`severity`, `status`), `dir` (`asc`/`desc`), `status` (`nouveau`, `en_cours`,
`resolu`, `cloture`, ou `ouverts`), `severity`, `category`, `site` (UUID),
`du` / `au` (`AAAA-MM-JJ`).

**Champs d'un incident** (JSON, ou multipart/form-data pour joindre des photos) :

| Champ | Obligatoire | Valeurs |
|---|---|---|
| `title` | oui | 200 caractères max |
| `category` | oui | `absence`, `retard`, `intrusion`, `vol`, `degradation`, `incendie`, `conflit`, `autre` |
| `severity` | oui | `faible`, `moyen`, `eleve`, `critique` |
| `site_id` | oui | UUID du site |
| `occurred_at` | oui | `AAAA-MM-JJTHH:MM`, heure du Niger |
| `description`, `notes` | non | texte |
| `reporter_employee_id` | non | UUID d'un employé |
| `reporter_name` | non | texte |
| `photos` | non | images, 5 Mo max chacune, 10 par envoi (multipart seulement) |

Transitions de statut : `nouveau → en_cours | resolu | cloture`,
`en_cours → resolu | cloture`, `resolu → en_cours | cloture`.

## Rapports de contrôle

Lecture et écriture : rôles `admin` et `operations`. Un responsable
opérationnel ne modifie que **ses propres** rapports (403 sinon).
Suppression : `admin` uniquement.

| Méthode | Chemin | Description |
|---|---|---|
| GET | `/api/rapports-controle` | Liste paginée (20 par page), avec les compteurs `expected`, `present`, `absent`, `en_retard` |
| GET | `/api/rapports-controle/agents-attendus?site=<uuid>&at=AAAA-MM-JJTHH:MM` | Agents affectés au site à cet instant (pour préremplir `agents`) |
| POST | `/api/rapports-controle` | Création → `201` |
| GET | `/api/rapports-controle/:id` | Détail + agents contrôlés + photos (URL signées 1 h) |
| PUT | `/api/rapports-controle/:id` | Remplace tous les champs et la liste des agents |
| PATCH | `/api/rapports-controle/:id` | Modifie seulement les champs envoyés (`agents` envoyé = liste remplacée) |
| DELETE | `/api/rapports-controle/:id` | Suppression (admin) → `204` |
| POST | `/api/rapports-controle/:id/photos` | Ajout de photos (multipart, champ `photos`) |
| DELETE | `/api/rapports-controle/:id/photos` | `{ path }` → `204` |

**Filtres de la liste** : `page`, `dir` (`asc`/`desc`, par date de contrôle),
`site` (UUID), `controleur` (UUID d'employé), `du` / `au` (`AAAA-MM-JJ`).

**Champs d'un rapport** :

| Champ | Obligatoire | Valeurs |
|---|---|---|
| `site_id` | oui | UUID du site contrôlé |
| `controller_id` | oui | UUID de l'employé contrôleur |
| `controlled_at` | oui | `AAAA-MM-JJTHH:MM`, heure du Niger |
| `notes` | non | texte |
| `agents` | oui (au moins 1) | `[{ employee_id, assignment_id?, presence, remark? }]` ; `presence` = `present`, `absent` ou `en_retard`. En multipart, chaîne JSON. |
| `photos` | non | images, 5 Mo max chacune, 10 par envoi (multipart seulement) |

```bash
curl -X POST http://localhost:3000/api/rapports-controle \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"site_id":"<uuid>","controller_id":"<uuid>","controlled_at":"2026-12-17T08:00",
       "agents":[{"employee_id":"<uuid>","presence":"present"},
                 {"employee_id":"<uuid>","presence":"en_retard","remark":"Arrivé à 8h20"}]}'
```

## Application mobile des clients (alertes)

Endpoints réservés aux **comptes clients**, créés par un administrateur dans la
fiche du client (« Compte de l'application mobile », un seul par client).
Ces comptes n'ont aucun rôle : ils n'accèdent ni à l'administration, ni aux
autres endpoints. Inversement, un compte d'administration est refusé ici (403).
Authentification par jeton Bearer uniquement.

| Méthode | Chemin | Corps | Réponse |
|---|---|---|---|
| POST | `/api/client/auth/login` | `{ email, password }` | `200 { account, session }` |
| POST | `/api/client/auth/refresh` | `{ refresh_token }` | `200 { account, session }` |
| POST | `/api/client/auth/logout` | — | `204` |
| GET | `/api/client/auth/me` | — | `200 { account }` |
| POST | `/api/client/alertes` | voir ci-dessous | `201 { data, message }` |

**Champs d'une alerte** (JSON) :

| Champ | Obligatoire | Valeurs |
|---|---|---|
| `latitude` | oui | nombre, de -90 à 90 |
| `longitude` | oui | nombre, de -180 à 180 |
| `accuracy` | non | précision du GPS en mètres |
| `message` | non | 500 caractères max |

Le client, l'heure et la référence (`ALR-AAAA-NNNN`) sont fixés par le serveur.
La position est celle du déclenchement : elle n'est pas suivie ensuite.
Un second envoi dans les 30 secondes renvoie l'alerte déjà créée : l'application
peut donc réessayer sans risque si le réseau est instable.

```bash
curl -X POST http://localhost:3000/api/client/alertes \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"latitude":13.5127,"longitude":2.1128,"accuracy":12}'
```

## Erreurs

Toujours `{ "error": { "message": "...", "errors": { "champ": "..." } } }`
(`errors` seulement pour une erreur de validation).

| Code | Cas |
|---|---|
| 400 | Corps JSON illisible |
| 401 | Pas de session, jeton expiré ou invalide |
| 403 | Compte désactivé, rôle insuffisant, rapport d'un autre auteur, origine refusée |
| 404 | Incident ou rapport introuvable |
| 405 | Méthode non prise en charge |
| 409 | Règle métier refusée (ex. transition de statut interdite) |
| 422 | Validation (détail par champ dans `errors`) |

## Exemple

```bash
# Connexion
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@exemple.ne","password":"..."}'

# Incidents ouverts, les plus graves d'abord
curl "http://localhost:3000/api/incidents?status=ouverts&sort=severity&dir=desc" \
  -H "Authorization: Bearer <access_token>"

# Création avec photo
curl -X POST http://localhost:3000/api/incidents \
  -H "Authorization: Bearer <access_token>" \
  -F title="Porte forcée" -F category=intrusion -F severity=eleve \
  -F site_id=<uuid> -F occurred_at=2026-12-16T22:30 -F photos=@photo.jpg

# Clôture
curl -X POST http://localhost:3000/api/incidents/<id>/status \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"cloture","comment":"Réglé avec le client"}'
```
