// Interface du tableau de bord. Chaque opération appelle l'API puis rafraîchit l'affichage,
// sans rechargement complet de la page.

const formatNombre = (n) => Number(n).toLocaleString("fr-FR");

// Appelle l'API et renvoie le JSON, ou lève une erreur avec le message renvoyé par le serveur.
async function appelApi(url, options = {}) {
  const reponse = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    throw new Error((donnees && donnees.erreur) || `Erreur ${reponse.status}`);
  }
  return donnees;
}

function afficherMessage(texte, type = "succes") {
  const message = document.getElementById("message");
  message.textContent = texte;
  message.className = type;
}

// Crée un élément avec son texte (textContent évite toute injection HTML).
function creerElement(balise, texte) {
  const el = document.createElement(balise);
  el.textContent = texte;
  return el;
}

async function chargerTableauDeBord() {
  const [{ nombre }, { totalSouhaits, quantiteCollectee }] = await Promise.all([
    appelApi("/api/lettres/nombre"),
    appelApi("/api/tableau-de-bord"),
  ]);
  document.getElementById("stat-lettres").textContent = formatNombre(nombre);
  document.getElementById("stat-souhaits").textContent = formatNombre(totalSouhaits);
  document.getElementById("stat-collecte").textContent =
    `${formatNombre(quantiteCollectee)} / ${formatNombre(totalSouhaits)}`;
}

async function chargerProduits() {
  const produits = await appelApi("/api/besoins/produits");
  const liste = document.getElementById("top-produits");
  liste.replaceChildren(
    ...produits.map((p) => creerElement("li", `${p.nom} : ${p.nombre} souhait(s)`))
  );
}

// Remplit la liste des catégories, le formulaire et le filtre à partir des souhaits.
async function chargerCategories() {
  const categories = await appelApi("/api/besoins/categories");

  document.getElementById("categories").replaceChildren(
    ...categories.map((c) => creerElement("li", `${c.nom} : ${c.nombre} souhait(s)`))
  );

  // On garde la valeur choisie par l'utilisateur quand on rafraîchit.
  const selectForm = document.getElementById("champ-categorie");
  const selectFiltre = document.getElementById("filtre-categorie");
  const choixForm = selectForm.value;
  const choixFiltre = selectFiltre.value;

  selectForm.replaceChildren(...categories.map((c) => new Option(c.nom, c.nom)));
  selectFiltre.replaceChildren(
    new Option("Toutes les catégories", ""),
    ...categories.map((c) => new Option(c.nom, c.nom))
  );

  if (choixForm) selectForm.value = choixForm;
  if (choixFiltre) selectFiltre.value = choixFiltre;
}

async function chargerDons() {
  const categorie = document.getElementById("filtre-categorie").value;
  const url = categorie ? `/api/dons?categorie=${encodeURIComponent(categorie)}` : "/api/dons";
  const dons = await appelApi(url);

  const corps = document.getElementById("table-dons");
  if (dons.length === 0) {
    const ligne = document.createElement("tr");
    const cellule = creerElement("td", "Aucun don pour le moment.");
    cellule.colSpan = 6;
    ligne.append(cellule);
    corps.replaceChildren(ligne);
    return;
  }

  corps.replaceChildren(...dons.map(creerLigneDon));
}

function creerLigneDon(don) {
  const ligne = document.createElement("tr");

  const boutonModifier = creerElement("button", "Modifier");
  boutonModifier.className = "secondaire";
  boutonModifier.addEventListener("click", () => modifierDon(don));

  const boutonSupprimer = creerElement("button", "Supprimer");
  boutonSupprimer.className = "danger";
  boutonSupprimer.addEventListener("click", () => supprimerDon(don));

  const actions = document.createElement("td");
  actions.append(boutonModifier, boutonSupprimer);

  ligne.append(
    creerElement("td", don.donneur),
    creerElement("td", don.produit),
    creerElement("td", don.categorie),
    creerElement("td", don.quantite),
    creerElement("td", new Date(don.dateReception).toLocaleDateString("fr-FR")),
    actions
  );
  return ligne;
}

// Rafraîchit tout l'affichage après une opération.
async function rafraichirTout() {
  await Promise.all([chargerTableauDeBord(), chargerProduits(), chargerCategories()]);
  await chargerDons();
}

async function ajouterDon(evenement) {
  evenement.preventDefault();
  const don = {
    donneur: document.getElementById("champ-donneur").value,
    produit: document.getElementById("champ-produit").value,
    categorie: document.getElementById("champ-categorie").value,
    quantite: Number(document.getElementById("champ-quantite").value),
  };
  try {
    await appelApi("/api/dons", { method: "POST", body: JSON.stringify(don) });
    document.getElementById("form-don").reset();
    await rafraichirTout();
    afficherMessage("Don enregistré.");
  } catch (err) {
    afficherMessage(err.message, "erreur");
  }
}

async function modifierDon(don) {
  const donneur = prompt("Nom du donneur :", don.donneur);
  if (donneur === null) return;
  const quantiteSaisie = prompt("Quantité :", don.quantite);
  if (quantiteSaisie === null) return;

  try {
    await appelApi(`/api/dons/${don._id}`, {
      method: "PUT",
      body: JSON.stringify({ donneur, quantite: Number(quantiteSaisie) }),
    });
    await rafraichirTout();
    afficherMessage("Don modifié.");
  } catch (err) {
    afficherMessage(err.message, "erreur");
  }
}

async function supprimerDon(don) {
  if (!confirm(`Supprimer le don de ${don.donneur} (${don.produit}) ?`)) return;

  try {
    await appelApi(`/api/dons/${don._id}`, { method: "DELETE" });
    await rafraichirTout();
    afficherMessage("Don supprimé.");
  } catch (err) {
    afficherMessage(err.message, "erreur");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("form-don").addEventListener("submit", ajouterDon);
  document.getElementById("filtre-categorie").addEventListener("change", () => {
    chargerDons().catch((err) => afficherMessage(err.message, "erreur"));
  });
  rafraichirTout().catch((err) => afficherMessage(err.message, "erreur"));
});
