const express = require("express");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");

const MONGO_URI = "mongodb://localhost:27017";
const DB_NAME = "noel_solidaire";
const PORT = process.env.PORT || 3000;

const client = new MongoClient(MONGO_URI);
const db = client.db(DB_NAME);
const lettres = db.collection("lettres");
const dons = db.collection("dons");

class ErreurHttp extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function compterSouhaits() {
  const [resultat] = await lettres
    .aggregate([{ $unwind: "$souhaits" }, { $count: "total" }])
    .toArray();
  return resultat ? resultat.total : 0;
}

async function sommeQuantitesDons() {
  const [resultat] = await dons
    .aggregate([{ $group: { _id: null, total: { $sum: "$quantite" } } }])
    .toArray();
  return resultat ? resultat.total : 0;
}

function classerSouhaits(champ, limite) {
  const pipeline = [
    { $unwind: "$souhaits" },
    { $match: { [`souhaits.${champ}`]: { $type: "string" } } },
    { $group: { _id: `$souhaits.${champ}`, nombre: { $sum: 1 } } },
    { $sort: { nombre: -1, _id: 1 } },
  ];
  if (limite) {
    pipeline.push({ $limit: limite });
  }
  pipeline.push({ $project: { _id: 0, nom: "$_id", nombre: 1 } });
  return lettres.aggregate(pipeline).toArray();
}

const CHAMPS_TEXTE = ["donneur", "produit", "categorie"];
const ID_VALIDE = /^[0-9a-fA-F]{24}$/;

function controlerDon(corps, partiel = false) {
  if (!corps || typeof corps !== "object" || Array.isArray(corps)) {
    throw new ErreurHttp(400, "Le corps de la requête doit être un objet JSON.");
  }

  const valeurs = {};

  for (const champ of CHAMPS_TEXTE) {
    if (!partiel || champ in corps) {
      const texte = corps[champ];
      if (typeof texte !== "string" || texte.trim() === "") {
        throw new ErreurHttp(400, `Le champ « ${champ} » doit être un texte non vide.`);
      }
      valeurs[champ] = texte.trim();
    }
  }

  if (!partiel || "quantite" in corps) {
    const quantite = corps.quantite;
    if (!Number.isInteger(quantite) || quantite <= 0) {
      throw new ErreurHttp(400, "La quantité doit être un nombre entier strictement positif.");
    }
    valeurs.quantite = quantite;
  }

  if (partiel && Object.keys(valeurs).length === 0) {
    throw new ErreurHttp(400, "Aucun champ modifiable fourni.");
  }

  return valeurs;
}

function controlerId(id) {
  if (!ID_VALIDE.test(id)) {
    throw new ErreurHttp(400, "Identifiant de don invalide.");
  }
}

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/lettres/nombre", async (req, res) => {
  res.json({ nombre: await lettres.countDocuments() });
});

app.get("/api/tableau-de-bord", async (req, res) => {
  const [totalSouhaits, quantiteCollectee] = await Promise.all([
    compterSouhaits(),
    sommeQuantitesDons(),
  ]);
  res.json({ totalSouhaits, quantiteCollectee });
});

app.get("/api/besoins/produits", async (req, res) => {
  res.json(await classerSouhaits("produit", 10));
});

app.get("/api/besoins/categories", async (req, res) => {
  res.json(await classerSouhaits("categorie"));
});

app.get("/api/dons", async (req, res) => {
  const { categorie } = req.query;
  if (categorie !== undefined && typeof categorie !== "string") {
    throw new ErreurHttp(400, "Le filtre categorie doit être un texte.");
  }
  const filtre = categorie ? { categorie } : {};
  res.json(await dons.find(filtre).sort({ dateReception: -1 }).toArray());
});

app.post("/api/dons", async (req, res) => {
  const don = { ...controlerDon(req.body), dateReception: new Date() };
  const resultat = await dons.insertOne(don);
  res.status(201).json({ ...don, _id: resultat.insertedId });
});

app.put("/api/dons/:id", async (req, res) => {
  controlerId(req.params.id);
  const modifie = await dons.findOneAndUpdate(
    { _id: new ObjectId(req.params.id) },
    { $set: controlerDon(req.body, true) },
    { returnDocument: "after" }
  );
  if (!modifie) {
    throw new ErreurHttp(404, "Don introuvable.");
  }
  res.json(modifie);
});

app.delete("/api/dons/:id", async (req, res) => {
  controlerId(req.params.id);
  const resultat = await dons.deleteOne({ _id: new ObjectId(req.params.id) });
  if (resultat.deletedCount !== 1) {
    throw new ErreurHttp(404, "Don introuvable.");
  }
  res.json({ supprime: true, id: req.params.id });
});

function identifiantManquant(req, res) {
  res.status(400).json({ erreur: "Identifiant du don manquant." });
}
app.put("/api/dons", identifiantManquant);
app.delete("/api/dons", identifiantManquant);

app.use("/api", (req, res) => {
  res.status(404).json({ erreur: "Route introuvable." });
});

app.use((err, req, res, next) => {
  if (err instanceof ErreurHttp) {
    return res.status(err.status).json({ erreur: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ erreur: "JSON invalide dans la requête." });
  }
  if (err.code === 121) {
    return res.status(400).json({ erreur: "Donnée refusée par la règle de validation de la collection dons." });
  }
  console.error(err);
  res.status(500).json({ erreur: "Erreur interne du serveur." });
});

async function demarrer() {
  await client.connect();
  console.log(`Connecté à MongoDB (${DB_NAME}).`);
  app.listen(PORT, () => {
    console.log(`Serveur lancé sur http://localhost:${PORT}`);
  });
}

demarrer().catch((err) => {
  console.error("Impossible de démarrer le serveur :", err.message);
  process.exit(1);
});
