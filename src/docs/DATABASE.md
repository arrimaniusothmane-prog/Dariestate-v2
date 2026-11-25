# Données & persistance

DarEstate est un MVP **sans base de données externe** : les données sont stockées dans des fichiers JSON locaux sous `data/`, créés automatiquement au premier accès. Ce choix permet de lancer la démo avec un simple `npm run dev`, sans installation de PostgreSQL ni variables supplémentaires.

> Ce document décrit l'implémentation actuelle. Pour une mise en production multi-instances, voir [Évolution](#évolution-vers-postgresql).

## Fichiers de données

| Fichier | Contenu | Couche serveur |
|---|---|---|
| `data/users.json` | Comptes, rôles, mots de passe hachés | `src/server/db.ts` |
| `data/properties.json` | Annonces immobilières | `src/server/properties.ts` |
| `data/marketplace.json` | Leads, visites, offres, favoris, messages | `src/server/marketplace.ts` |
| `data/transactions.json` | Transactions et commissions | `src/server/transactions.ts` |
| `data/demands.json` | Demandes issues des formulaires publics | `src/server/demands.ts` |
| `data/uploads/` | Photos téléversées via `/api/uploads` | `src/app/api/uploads/` |

Le dossier `data/` est ignoré par Git : aucun état de démo n'est versionné.

## Jeu de départ

- Les biens et les comptes principaux sont définis dans `src/data/properties.ts` (`mockUsers`, `mockProperties`).
- Des comptes supplémentaires (agent, acheteur, vendeur suspendu) sont ajoutés dans `src/server/db.ts` (`extraSeed`).
- `marketplace.json`, `transactions.json` et `demands.json` sont initialisés avec quelques exemples cohérents avec les biens et les utilisateurs.

**Réinitialiser la démo** : arrêter le serveur, supprimer `data/*.json` (et `data/uploads/`), puis redémarrer. Les fichiers sont régénérés automatiquement.

## Modèle métier

Les types sont centralisés dans `src/types/index.ts` :

`User`, `Property`, `Lead`, `Visit`, `Offer`, `Transaction`, `Commission`, `Message`, `Notification`, `Demande`, `Review`, ainsi que les enums `UserRole`, `PropertyCategory`, `PropertyStatus`, `LeadStatus`, `OfferStatus`, `TransactionStatus`, `CommissionStatus`, `DemandeType` et `DemandeStatus`.

Relations principales :

```
User 1──N Property        (sellerId)
User 1──N Lead            (buyerId / sellerId)
User 1──N Offer           (buyerId)
Lead 1──N Visit
Property 1──N Lead / Visit / Offer / Transaction
Transaction 1──N Commission
Formulaire public 1──1 Demande
```

## Accès et sécurité

- Le navigateur passe exclusivement par les routes API (`src/app/api/`) ; il n'écrit jamais directement dans les fichiers.
- `src/server/auth.ts` expose `requireUser()` et `requireAdmin()` pour protéger les routes sensibles. Le compte administrateur principal est identifié par `DARESTATE_ADMIN_EMAIL` (`src/lib/admin.ts`) et transmis au client sous forme de booléen `User.isMainAdmin`.
- `toPublicUser()` (`src/server/db.ts`) retire le mot de passe des réponses API.
- Les mots de passe sont hachés avec scrypt et un sel aléatoire (`src/server/password.ts`) ; les mots de passe en clair de l'ancien jeu de données sont convertis à la première connexion réussie.
- Les téléversements sont limités à 5 fichiers image de 5 Mo maximum, avec extension et type contrôlés.

## Évolution vers PostgreSQL

Pour passer à l'échelle, le modèle relationnel ci-dessus se transpose directement en tables (UUID, clés étrangères, index sur `slug`, `status`, `city`, `price`, `createdAt`) avec une RLS par rôle : biens publiés lisibles publiquement, favoris et messages limités à leur propriétaire, transactions visibles par acheteur/vendeur/admin. Le stockage fichier reste suffisant pour la démonstration et les tests fonctionnels.
