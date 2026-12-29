# Africa Security — Administration

Interface d'administration pour la gestion d'une société de sécurité privée
(personnel, clients, sites, équipes, affectations, rapports de contrôle, incidents).

Cette étape couvre **uniquement le front-end** : design system, layout et pages
des modules avec leurs états vides. Aucune donnée n'est encore lue ni enregistrée :
Supabase (Auth, base de données, Storage, RLS) sera branché à l'étape suivante.

## Démarrer

Prérequis : Node.js 20.9 ou plus récent.

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000 (redirige vers le tableau de bord).

- `/connexion` : page de connexion (interface et validation côté client uniquement)
- `/design-system` : page de référence du design system (couleurs, typographie, composants)

## Rédaction des courriers par IA

Le bouton « Rédiger avec l'IA » du formulaire des courriers utilise l'API Gemini.
Ajoutez `GEMINI_API_KEY=` (clé créée sur https://aistudio.google.com/apikey)
dans `.env.local`, puis redémarrez `npm run dev`. La clé reste côté serveur.
`GEMINI_MODEL` permet de changer de modèle (par défaut `gemini-3.6-flash`).
Si Gemini est surchargé (503) ou que le quota est atteint (429), chaque modèle
est réessayé une fois, puis les modèles de `GEMINI_FALLBACK_MODELS` prennent le
relais (par défaut `gemini-3.5-flash-lite`, puis `gemini-3.8-flash`), en 75 s
au plus au total.

## Alertes des clients

La page « Alertes » affiche sur une carte OpenStreetMap les alertes déclenchées
par les clients, en temps réel (Supabase Realtime, avec une relecture toutes les
15 secondes en secours). Elle demande la migration
`supabase/migrations/20261229000100_alerts.sql`.

Pour l'essayer sans l'application mobile :

```bash
node --env-file=.env.local scripts/alerte-test.mjs "Nom du client"
```

Les endpoints utilisés par l'application mobile sont décrits dans `docs/API.md`.

## Stack

- Next.js 16 (App Router), JavaScript uniquement
- Tailwind CSS 4
- shadcn/ui (composants copiés dans `src/components/ui`, style new-york, Radix)
- Lucide React pour toutes les icônes
- Geist (paquet `geist`, police locale, aucune requête externe)
- next-themes : thèmes Clair / Sombre / Système, choix mémorisé (`localStorage`, clé `asn-theme`), sans flash au chargement

## Organisation

```
src/
  app/
    layout.js              Racine : police Geist, ThemeProvider, notifications
    globals.css            Design system : variables CSS des deux thèmes
    (auth)/connexion/      Page de connexion
    (app)/layout.js        Sidebar + en-tête (fil d'Ariane, thème, profil)
    (app)/<module>/        Une page par module
  components/
    ui/                    Composants shadcn/ui personnalisés
    layout/                Sidebar, en-tête, sélecteur de thème, menu profil
    shared/                En-tête de page, tableau de gestion, barre de filtres, badges de statut
  config/
    navigation.js          Structure du menu (source unique)
    statuses.js            Statuts métier -> couleurs de badge
```

## Règles du design system

- Toutes les couleurs passent par les variables de `globals.css` : jamais de couleur fixe dans les pages.
- Bleu (`--primary`) : actions principales, navigation active, liens, sélection.
- Vert / orange / rouge / gris : statuts uniquement (voir `config/statuses.js`).
- Rayons sobres (6 px), bordures fines, pas d'ombres décoratives ni de dégradés.
- Les actions non encore branchées sont affichées **désactivées** avec une infobulle,
  pour ne jamais simuler une fonctionnalité.

## Ajouter un composant shadcn/ui

`components.json` est configuré en JavaScript (`"tsx": false`) :

```bash
npx shadcn@latest add <composant>
```

Penser ensuite à l'aligner sur le design system (hauteur 32 px, `bg-card`, pas d'ombre).
