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
      <article class="procedure-card" data-procedure-title="${procedure.title}">
        <button class="procedure-open" type="button" data-procedure-title="${procedure.title}" aria-label="Ouvrir le guide ${procedure.title}" onclick="openProcedureDetail(this)">
        <span class="procedure-icon" aria-hidden="true">${procedure.icon}</span>
        <p class="procedure-category">${procedure.category}</p>
        <h3>${procedure.title}</h3>
        <div class="procedure-foot"><span>${country.flag} ${country.name}</span><span class="status-pill">Fiche en préparation</span></div>
        </button>
      </article>`).join("")
    : `<p class="empty-state">Aucune démarche trouvée. Essayez un autre mot-clé ou une autre catégorie.</p>`;
  procedureGrid.querySelectorAll(".procedure-open").forEach((button) => {
    button.addEventListener("click", () => openProcedureDetail(button));
  });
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
  searchSupabase(document.querySelector("#site-search").value);
  recordSearch(document.querySelector("#site-search").value);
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

const supabaseUrl = (window.AFROGUIDE_SUPABASE_URL || "").replace(/\/$/, "");
const supabaseAnonKey = window.AFROGUIDE_SUPABASE_ANON_KEY || "";
let authSession = null;
let authMode = "login";

function supabaseEnabled() {
  return /^https?:\/\//.test(supabaseUrl) && supabaseAnonKey.length > 0;
}

async function supabaseRequest(path, options = {}) {
  if (!supabaseEnabled()) throw new Error("SUPABASE_NOT_CONFIGURED");
  const headers = {
    apikey: supabaseAnonKey,
    "Content-Type": "application/json",
    ...(authSession?.access_token ? { Authorization: `Bearer ${authSession.access_token}` } : {}),
    ...(options.headers || {}),
  };
  const response = await fetch(`${supabaseUrl}${path}`, { ...options, headers });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.msg || body.message || body.error_description || `Erreur HTTP ${response.status}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function searchSupabase(query) {
  if (!supabaseEnabled()) return;
  try {
    const country = countries.find((item) => item.code === selectedCountry);
    const results = await supabaseRequest("/rest/v1/rpc/search_procedures", {
      method: "POST",
      body: JSON.stringify({
        search_query: query,
        country_uuid: null,
        category_uuid: null,
        result_limit: 20,
      }),
    });
    if (Array.isArray(results)) {
      const countryName = country?.name;
      if (results.length) {
        procedureGrid.innerHTML = results.map((result) => `
          <article class="procedure-card">
            <button class="procedure-open" type="button" data-proabase-id="${result.id}" onclick="openProcedureDetail(this)">
              <span class="procedure-icon" aria-hidden="true">▤</span>
              <p class="procedure-category">${result.category_name || "Démarche"}</p>
              <h3>${escapeHtml(result.title)}</h3>
              <div class="procedure-foot"><span>${escapeHtml(result.country_name || countryName || "")}</span><span class="status-pill">Guide vérifié</span></div>
            </button>
          </article>`).join("");
        procedureGrid.querySelectorAll(".procedure-open").forEach((button) => {
          button.addEventListener("click", () => openProcedureDetail(button));
        });
      }
    }
  } catch (error) {
    if (error.message !== "SUPABASE_NOT_CONFIGURED") showToast("La recherche distante est momentanément indisponible.");
  }
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = String(value ?? "");
  return element.innerHTML;
}

async function recordSearch(query) {
  if (!authSession || !query.trim()) return;
  try {
    await supabaseRequest("/rest/v1/search_history", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ query: query.trim() }),
    });
  } catch (_) {
    // The public search remains available if personal history cannot be saved.
  }
}

const accountDialog = document.querySelector("#account-dialog");
const authForm = document.querySelector("#auth-form");
const authPanel = document.querySelector("#auth-panel");
const profilePanel = document.querySelector("#profile-panel");

document.querySelector("#open-account").addEventListener("click", () => accountDialog.showModal());
accountDialog.querySelector(".dialog-close").addEventListener("click", () => accountDialog.close());

document.querySelector("#show-signup").addEventListener("click", () => {
  authMode = authMode === "signup" ? "login" : "signup";
  authForm.querySelector('button[type="submit"]').textContent = authMode === "signup" ? "Créer mon compte" : "Se connecter";
});

document.querySelector("#password-reset").addEventListener("click", async () => {
  const email = authForm.elements.email.value.trim();
  if (!email) return showToast("Saisissez votre adresse e-mail avant la récupération.");
  try {
    await supabaseRequest("/auth/v1/recover", { method: "POST", body: JSON.stringify({ email }) });
    showToast("Si ce compte existe, un e-mail de récupération a été envoyé.");
  } catch (error) {
    showToast(error.message === "SUPABASE_NOT_CONFIGURED" ? "Compte distant non configuré." : error.message);
  }
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = authForm.elements.email.value.trim();
  const password = authForm.elements.password.value;
  if (!supabaseEnabled()) return showToast("Le compte utilisateur sera disponible après configuration de Supabase.");
  try {
    const path = authMode === "signup"
      ? "/auth/v1/signup"
      : "/auth/v1/token?grant_type=password";
    authSession = await supabaseRequest(path, { method: "POST", body: JSON.stringify({ email, password }) });
    if (!authSession.access_token) throw new Error("Le compte a été créé. Confirmez votre e-mail avant de vous connecter.");
    localStorage.setItem("afroguide-session", JSON.stringify(authSession));
    await refreshProfile();
  } catch (error) {
    showToast(error.message);
  }
});

async function refreshProfile() {
  if (!authSession?.access_token) {
    authPanel.hidden = false;
    profilePanel.hidden = true;
    return;
  }
  authPanel.hidden = true;
  profilePanel.hidden = false;
  document.querySelector("#profile-name").textContent = authSession.user?.email || "Mon compte";
  document.querySelector("#profile-meta").textContent = "Profil personnel AFROGUIDE";
  await loadPersonalData();
}

async function loadPersonalData() {
  try {
    const favorites = await supabaseRequest("/rest/v1/favorites?select=procedure_id,procedures(title,slug)&order=created_at.desc");
    document.querySelector("#favorite-list").innerHTML = favorites.length
      ? favorites.map((item) => `<span>${escapeHtml(item.procedures?.title || "Démarche")}</span>`).join("")
      : "Aucun favori enregistré.";
    const reminders = await supabaseRequest("/rest/v1/user_reminders?select=title,due_at,completed&order=due_at.asc");
    document.querySelector("#reminder-list").innerHTML = reminders.length
      ? reminders.map((item) => `<span>${escapeHtml(item.title)} — ${item.due_at ? new Date(item.due_at).toLocaleDateString("fr-FR") : "Date à confirmer"}</span>`).join("")
      : "Aucun rappel enregistré.";
  } catch (_) {
    showToast("Impossible de charger les données personnelles pour le moment.");
  }
}

document.querySelector("#sign-out").addEventListener("click", () => {
  authSession = null;
  localStorage.removeItem("afroguide-session");
  refreshProfile();
});

const procedureDialog = document.querySelector("#procedure-dialog");
const procedureDetail = document.querySelector("#procedure-detail");
procedureDialog.querySelector(".dialog-close").addEventListener("click", () => procedureDialog.close());

function openProcedureDetail(button) {
  const title = button.dataset.procedureTitle || button.querySelector("h3")?.textContent || "Démarche";
  const country = countries.find((item) => item.code === selectedCountry);
  procedureDetail.innerHTML = `
      <p class="eyebrow">${escapeHtml(country?.name || "")}</p>
      <h2 id="procedure-title">${escapeHtml(title)}</h2>
      <p class="verification-banner"><strong>Information à vérifier</strong> — aucune donnée administrative n'a été confirmée pour cette fiche.</p>
      <section><h3>À propos</h3><p>Cette démarche est en préparation. Le contenu définitif sera publié uniquement avec les informations officielles vérifiées.</p></section>
      <section><h3>Conditions d'éligibilité</h3><p><strong>Information à vérifier</strong></p></section>
      <section><h3>Documents nécessaires</h3><p><strong>Information à vérifier</strong></p></section>
      <section><h3>Étapes</h3><ol><li><strong>Information à vérifier</strong></li></ol></section>
      <section><h3>Administration compétente</h3><p><strong>Information à vérifier</strong></p></section>
      <section><h3>Frais administratifs</h3><p><strong>Information à vérifier</strong></p></section>
      <section><h3>Délai officiel</h3><p><strong>Information à vérifier</strong></p></section>
      <section><h3>Paiement officiel</h3><p><strong>Information à vérifier</strong></p></section>
      <section><h3>Sources officielles</h3><p><strong>Information à vérifier</strong></p></section>
      <section><h3>Dernière vérification</h3><p><strong>Information à vérifier</strong></p></section>
      <div class="procedure-actions">
        <button type="button" class="button button-primary" id="print-procedure">Télécharger ou imprimer en PDF</button>
        <button type="button" class="button button-light" id="favorite-procedure">Ajouter aux favoris</button>
      </div>`;
  procedureDialog.showModal();
  procedureDetail.querySelector("#print-procedure").addEventListener("click", () => window.print());
  procedureDetail.querySelector("#favorite-procedure").addEventListener("click", async () => {
    if (!authSession) {
      procedureDialog.close();
      accountDialog.showModal();
      showToast("Connectez-vous pour enregistrer cette démarche.");
      return;
    }
    showToast("La fonction favori sera liée à la fiche publiée dans Supabase.");
  });
}
window.openProcedureDetail = openProcedureDetail;

document.querySelector("#delete-account").addEventListener("click", async () => {
  if (!window.confirm("Supprimer définitivement votre compte AFROGUIDE ?")) return;
  try {
    await supabaseRequest("/auth/v1/user", { method: "DELETE" });
    authSession = null;
    localStorage.removeItem("afroguide-session");
    refreshProfile();
    showToast("Compte supprimé.");
  } catch (error) {
    showToast(error.message);
  }
});

const savedSession = localStorage.getItem("afroguide-session");
if (savedSession) {
  try {
    authSession = JSON.parse(savedSession);
  } catch (_) {
    localStorage.removeItem("afroguide-session");
  }
}
refreshProfile();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Impossible d'enregistrer le service worker AFROGUIDE.", error);
    });
  });
}
