const countries = [
  { code: "CI", name: "Côte d'Ivoire", flag: "🇨🇮", region: "Afrique de l'Ouest" },
  { code: "BF", name: "Burkina Faso", flag: "🇧🇫", region: "Afrique de l'Ouest" },
  { code: "ML", name: "Mali", flag: "🇲🇱", region: "Afrique de l'Ouest" },
  { code: "SN", name: "Sénégal", flag: "🇸🇳", region: "Afrique de l'Ouest" },
  { code: "BJ", name: "Bénin", flag: "🇧🇯", region: "Afrique de l'Ouest" },
];

const categories = [
  ["État civil et identité", "◉"],
  ["Carte nationale d'identité", "▣"],
  ["Passeport et documents de voyage", "✈"],
  ["Actes de naissance et de mariage", "▤"],
  ["Éducation et formation", "⌂"],
  ["Concours et examens", "✎"],
  ["Emploi et recrutement", "↗"],
  ["Création d'entreprise", "▦"],
  ["Commerce et entrepreneuriat", "◇"],
  ["Fiscalité et impôts", "∑"],
  ["Permis et transport", "⌁"],
  ["Immigration et séjour", "◎"],
  ["Services publics", "▥"],
  ["Famille et affaires sociales", "♡"],
  ["Santé et protection sociale", "+"],
];

const procedures = [
  { title: "Demander un acte de naissance", category: "État civil et identité", icon: "▤" },
  { title: "Préparer une demande de passeport", category: "Passeport et documents de voyage", icon: "✈" },
  { title: "Renouveler une carte d'identité", category: "Carte nationale d'identité", icon: "▣" },
  { title: "Créer une entreprise", category: "Création d'entreprise", icon: "▦" },
];

const translations = {
  fr: {
    slogan: "L'Afrique simplifie vos démarches.",
    "nav.home": "Accueil", "nav.countries": "Pays", "nav.procedures": "Démarches",
    "nav.categories": "Catégories", "nav.news": "Actualités", "nav.assistant": "Assistant",
    "nav.about": "À propos", "nav.contact": "Contact",
  },
};

const t = (key) => translations.fr[key] || key;
document.documentElement.lang = "fr";
document.querySelectorAll("[data-i18n]").forEach((element) => {
  element.textContent = t(element.dataset.i18n);
});

const countryGrid = document.querySelector("#country-grid");
const countrySelect = document.querySelector("#procedure-country");
const categoryGrid = document.querySelector("#category-grid");
const procedureGrid = document.querySelector("#procedure-grid");
const toast = document.querySelector("#toast");
let selectedCountry = "CI";
let selectedCategory = "";
let toastTimer;

function renderCountries() {
  countryGrid.innerHTML = countries.map((country) => `
    <button class="country-card" type="button" data-country="${country.code}" aria-pressed="${country.code === selectedCountry}">
      <span class="country-flag" aria-hidden="true">${country.flag}</span>
      <span><b>${country.name}</b><small>${country.region}</small></span>
    </button>`).join("");
  countrySelect.innerHTML = countries.map((country) =>
    `<option value="${country.code}" ${country.code === selectedCountry ? "selected" : ""}>${country.flag} ${country.name}</option>`,
  ).join("");
}

function renderCategories() {
  categoryGrid.innerHTML = categories.map(([name, icon]) => `
    <button class="category-card" type="button" data-category="${name}" aria-pressed="${selectedCategory === name}">
      <span class="category-icon" aria-hidden="true">${icon}</span><b>${name}</b>
    </button>`).join("");
}

function renderProcedures(query = "") {
  const country = countries.find((item) => item.code === selectedCountry);
  const normalizedQuery = query.trim().toLocaleLowerCase("fr");
  const visibleProcedures = procedures.filter((procedure) =>
    (!selectedCategory || procedure.category === selectedCategory)
    && (!normalizedQuery || `${procedure.title} ${procedure.category}`.toLocaleLowerCase("fr").includes(normalizedQuery)),
  );
  procedureGrid.innerHTML = visibleProcedures.length
    ? visibleProcedures.map((procedure) => `
      <article class="procedure-card">
        <span class="procedure-icon" aria-hidden="true">${procedure.icon}</span>
        <p class="procedure-category">${procedure.category}</p>
        <h3>${procedure.title}</h3>
        <div class="procedure-foot"><span>${country.flag} ${country.name}</span><span class="status-pill">Fiche en préparation</span></div>
      </article>`).join("")
    : `<p class="empty-state">Aucune démarche trouvée. Essayez un autre mot-clé ou une autre catégorie.</p>`;
}

function selectCountry(code) {
  if (!countries.some((country) => country.code === code)) return;
  selectedCountry = code;
  renderCountries();
  countrySelect.value = code;
  renderProcedures(document.querySelector("#site-search").value);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3200);
}

countryGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-country]");
  if (button) {
    selectCountry(button.dataset.country);
    document.querySelector("#procedures").scrollIntoView({ behavior: "smooth" });
  }
});

countrySelect.addEventListener("change", (event) => selectCountry(event.target.value));
categoryGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  selectedCategory = selectedCategory === button.dataset.category ? "" : button.dataset.category;
  renderCategories();
  renderProcedures(document.querySelector("#site-search").value);
  document.querySelector("#procedures").scrollIntoView({ behavior: "smooth" });
});

document.querySelector("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  selectedCategory = "";
  renderCategories();
  renderProcedures(document.querySelector("#site-search").value);
  document.querySelector("#procedures").scrollIntoView({ behavior: "smooth" });
});

document.querySelector("#site-search").addEventListener("input", (event) => renderProcedures(event.target.value));

document.querySelector(".theme-toggle").addEventListener("click", (event) => {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("afroguide-theme", isDark ? "dark" : "light");
  event.currentTarget.setAttribute("aria-label", isDark ? "Activer le mode clair" : "Activer le mode sombre");
});
if (localStorage.getItem("afroguide-theme") === "dark") {
  document.body.classList.add("dark");
  document.querySelector(".theme-toggle").setAttribute("aria-label", "Activer le mode clair");
}

const menuButton = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
menuButton.addEventListener("click", () => {
  const isOpen = primaryNav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
});
primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    primaryNav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Ouvrir le menu");
  }
});

document.querySelector("#current-year").textContent = new Date().getFullYear();
document.querySelector(".assistant-copy .button").addEventListener("click", () => {
  showToast("Choisissez un pays et une démarche pour commencer votre parcours.");
});
document.querySelector(".update-inner .button").addEventListener("click", () => {
  showToast("Chaque démarche sera publiée avec ses références officielles vérifiées.");
});

renderCountries();
renderCategories();
renderProcedures();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Impossible d'enregistrer le service worker AFROGUIDE.", error);
    });
  });
}
