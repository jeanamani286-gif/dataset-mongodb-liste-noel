# Noël solidaire : tableau de bord

Application web pour suivre les souhaits des lettres au Père Noël et les dons reçus. Elle utilise Node.js, Express et MongoDB.

## Prérequis

- Node.js
- MongoDB lancé en local sur `mongodb://localhost:27017`
- Une base `noel_solidaire` avec les collections `lettres` et `dons`

## Lancer le projet

```powershell
cd C:\SQL2025\dataset-mongodb-liste-noel
npm install
npm start
```

Puis ouvre http://localhost:3000 dans ton navigateur.

## Contenu

- `server.js` : serveur Express, connexion MongoDB et routes API
- `public/` : interface (HTML, CSS, JavaScript)
- `schema-dons.json` : règle de validation de la collection `dons`
- `lettres/` : lettres d'origine, par école et par classe
- `package.json` : dépendances et script de lancement

## Schéma des données

### Collection `lettres`

Une lettre par enfant, importée depuis les fichiers JSON de `lettres/`.

| Champ | Type | Description |
|---|---|---|
| `prenom` | texte | Prénom de l'enfant |
| `sexe` | texte | `M` ou `F` |
| `age` | nombre | Âge de l'enfant |
| `codePostal` | texte | Code postal |
| `ecole` | texte | Nom de l'école |
| `arrondissement` | texte | Ex. `Lyon 6e` |
| `commentaire` | texte | Message libre de l'enfant |
| `souhaits` | tableau | Liste des cadeaux demandés (voir ci-dessous) |

Chaque élément de `souhaits` :

| Champ | Type | Description |
|---|---|---|
| `produit` | texte | Nom du cadeau |
| `categorie` | texte | Catégorie du cadeau |
| `prix` | nombre | Prix indicatif |
| `devise` | texte | Ex. `EUR` |

### Collection `dons`

Un document par don reçu. Les règles de validation sont dans `schema-dons.json`.

| Champ | Type | Obligatoire | Règle |
|---|---|---|---|
| `donneur` | texte | oui | Non vide |
| `produit` | texte | oui | Non vide |
| `categorie` | texte | oui | Non vide |
| `quantite` | entier | oui | Strictement positif |
| `dateReception` | date | oui | Renseignée par le serveur |

## Routes API principales

- `GET /api/lettres/nombre` : nombre de lettres
- `GET /api/tableau-de-bord` : total des souhaits et quantité collectée
- `GET /api/besoins/produits` : dix produits les plus demandés
- `GET /api/besoins/categories` : souhaits par catégorie
- `GET /api/dons` : liste des dons, filtrable avec `?categorie=`
- `POST /api/dons` : ajouter un don
- `PUT /api/dons/:id` : modifier un don
- `DELETE /api/dons/:id` : supprimer un don
