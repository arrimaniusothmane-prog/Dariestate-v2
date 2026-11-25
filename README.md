# DarEstate — Marketplace immobilière premium au Maroc

DarEstate est une plateforme immobilière **clé en main** (MVP démontrable) qui met en relation acheteurs, vendeurs, agents et administrateurs. Elle couvre la découverte de biens, la gestion des demandes, des visites, des offres, des transactions et des commissions.

> Interface en français · Données de démo incluses · Aucun service externe requis.

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Démarrage rapide](#démarrage-rapide)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Parcours de démo (5 min)](#parcours-de-demo-5-min)
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [Données et persistance](#données-et-persistance)
- [Variables d'environnement](#variables-denvironnement)
- [Scripts](#scripts)
- [Sécurité](#sécurité)
- [Limites du MVP](#limites-du-mvp)

---

## Fonctionnalités

**Espace public**

- Catalogue de 12 biens (villas, appartements, terrains…) avec recherche multi-critères, filtres et tri.
- Fiches détaillées avec galerie, caractéristiques, agent responsable et biens similaires.
- Pages vitrines : achat, vente, estimation, investissement, construction, à propos, aide et mentions légales.
- Formulaires de contact, de demande de devis et de publication centralisés dans la boîte de réception admin.
- SEO : métadonnées par page, Open Graph, JSON-LD, `sitemap.xml`, `robots.txt`.

**Espace acheteur**

- Favoris, demandes de visite, offres (avec contre-offres), messages, profil.

**Espace vendeur / agent**

- Publication et édition d'annonces, suivi des leads, visites, offres, transactions, commissions, profil.

**Espace administrateur** (compte principal uniquement)

- Vue d'ensemble et reporting, gestion des utilisateurs, annonces, leads, offres, visites, transactions, commissions.
- Boîte de réception unifiée des demandes (`/admin/demands`) avec changement de statut.
- Suivi de sécurité et paramètres du compte.

---

## Démarrage rapide

Prérequis : **Node.js ≥ 20.9** et npm.

```bash
npm install
cp .env.example .env.local   # facultatif : valeurs de démo déjà fonctionnelles
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). Les fichiers `data/*.json` sont générés automatiquement au premier accès.

Pour une vérification complète avant présentation :

```bash
npm run lint
npm run typecheck
npm run build
npm start
```

---

## Comptes de démonstration

Tous les mots de passe ci-dessous sont ceux du jeu de données de démo (jamais utiliser en production).

| Rôle | Email | Mot de passe | Redirection après connexion |
|---|---|---|---|
| Administrateur principal | `arrimaniusothmane@gmail.com` | `Othmane@123` | `/admin` |
| Vendeur | `mohamed@example.com` | `demo1234` | `/seller` |
| Acheteur | `youssef@example.com` | `demo1234` | `/buyer` |
| Agent | `salma@darestimate.ma` | `demo1234` | `/seller` |
| Admin secondaire | `admin@darestimate.ma` | `demo1234` | `/buyer` (accès `/admin` refusé) |

Le compte administrateur principal est configurable via `DARESTATE_ADMIN_EMAIL` / `DARESTATE_ADMIN_PASSWORD`. L'accès à `/admin` est vérifié côté serveur, pas seulement dans l'interface.

---

## Parcours de démo (5 min)

1. **Découverte** — `/properties` : filtrer par ville, catégorie et budget, puis ouvrir une fiche.
2. **Demande** — sur une fiche, utiliser « Contacter le vendeur » ou « Demander une visite » ; soumettre un devis depuis `/construction`.
3. **Acheteur** — se connecter avec `youssef@example.com`, ajouter un bien aux favoris et consulter `/buyer`.
4. **Vendeur** — se connecter avec `mohamed@example.com`, consulter les leads et les offres reçus.
5. **Admin** — se connecter avec le compte principal, ouvrir `/admin/demands` : toutes les demandes des formulaires y sont centralisées avec leur statut.

---

## Stack technique

- **Next.js 16** (App Router, Server Components, API Routes) et **React 19**
- **TypeScript** strict, **Tailwind CSS 4**, **Radix UI / Base UI**, **lucide-react**
- **Stockage JSON local** (sans base de données à installer)
- **SEO** intégré (`src/lib/seo.ts`, `sitemap.ts`, `robots.ts`, `manifest.ts`)

---

## Architecture

```
src/
├── app/                 # Pages et routes API (App Router)
│   ├── admin/           # Espace administrateur + garde côté client
│   ├── api/             # Authentification, biens, demandes, favoris, uploads…
│   ├── buyer|seller/    # Tableaux de bord métier
│   └── (pages publiques)
├── components/          # UI réutilisable, layout, formulaires, modales, providers
├── data/                # Jeu de données initial (biens, utilisateurs)
├── hooks/               # Hooks clients (biens, favoris)
├── lib/                 # Utilitaires, SEO, validation, config admin, i18n
├── server/              # Accès aux données, auth, mot de passe, limite de débit
├── services/            # Clients fetch côté navigateur
└── types/               # Types métier partagés
data/                    # Données persistantes générées à l'exécution (ignorées par Git)
```

Les mutations sensibles passent par les routes API : le navigateur n'écrit jamais directement dans les fichiers JSON. Voir [`src/docs/DATABASE.md`](src/docs/DATABASE.md) pour le détail du modèle de données.

---

## Données et persistance

Les fichiers `data/users.json`, `properties.json`, `marketplace.json`, `transactions.json` et `demands.json` sont créés automatiquement depuis le jeu de départ (`src/data/properties.ts`, `src/server/db.ts`). Les photos téléversées via les formulaires vont dans `data/uploads/`.

**Réinitialiser la démo** : arrêter le serveur, supprimer `data/*.json` (et `data/uploads/` si souhaité), puis redémarrer. Comme `data/` est ignoré par Git, aucun état de démo n'est versionné.

---

## Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `DARESTATE_DEFAULT_PASSWORD` | `demo1234` | Mot de passe des comptes de démo |
| `DARESTATE_ADMIN_EMAIL` | `arrimaniusothmane@gmail.com` | Email du compte admin principal |
| `DARESTATE_ADMIN_PASSWORD` | `Othmane@123` | Mot de passe du compte admin principal |
| `NEXT_PUBLIC_SITE_URL` | `https://www.darestimate.ma` | URLs canoniques, sitemap, Open Graph |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | — | Code de vérification Search Console |

Toutes sont documentées dans [`.env.example`](.env.example). En production, **remplacer impérativement** les deux mots de passe.

---

## Scripts

| Commande | Description |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm start` | Serveur de production (après build) |
| `npm run lint` | ESLint (Next.js + TypeScript) |
| `npm run typecheck` | Vérification TypeScript sans émission |

---

## Sécurité

- Mots de passe hachés avec **scrypt + sel** (`src/server/password.ts`) ; les mots de passe en clair de l'ancien jeu de données sont migrés à la première connexion.
- Session dans un cookie **httpOnly / SameSite=Lax / Secure en production** (`src/server/auth.ts`).
- Contrôle d'accès serveur (`requireUser`, `requireAdmin`) sur les routes API sensibles ; l'identité d'admin principal est calculée côté serveur et exposée via `User.isMainAdmin`.
- Limite de tentatives de connexion en mémoire (`src/server/rate-limit.ts`).
- En-têtes de sécurité HTTP dans `next.config.ts`, téléversements d'images filtrés par type et taille.

---

## Limites du MVP

- Stockage JSON local mono-instance : adapté à une démo, à migrer vers PostgreSQL pour une mise en production multi-instances.
- Réinitialisation de mot de passe et envoi d'emails : pris en charge par le support via `/contact`.
- Pas de paiement en ligne : les transactions et commissions sont suivies dans l'administration.

---

DarEstate · Projet de démonstration · Casablanca, Maroc
