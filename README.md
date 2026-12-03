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

## Routes API principales

- `GET /api/lettres/nombre` : nombre de lettres
- `GET /api/tableau-de-bord` : total des souhaits et quantité collectée
- `GET /api/besoins/produits` : dix produits les plus demandés
- `GET /api/besoins/categories` : souhaits par catégorie
- `GET /api/dons` : liste des dons, filtrable avec `?categorie=`
- `POST /api/dons` : ajouter un don
- `PUT /api/dons/:id` : modifier un don
- `DELETE /api/dons/:id` : supprimer un don
