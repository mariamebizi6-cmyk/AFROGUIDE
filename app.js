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
const nativePlugins = window.AfroguideNative;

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
        <button class="procedure-open" type="button" data-procedure-title="${procedure.title}" aria-label="Ouvrir le guide ${procedure.title}">
        <span class="procedure-icon" aria-hidden="true">${procedure.icon}</span>
        <p class="procedure-category">${procedure.category}</p>
        <h3>${procedure.title}</h3>
        <div class="procedure-foot"><span>${country.flag} ${country.name}</span><span class="status-pill">Fiche en préparation</span></div>
        </button>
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
    const countryRows = await supabaseRequest(`/rest/v1/countries?select=id&code=eq.${country.code}&limit=1`);
    const categoryRows = selectedCategory
      ? await supabaseRequest(`/rest/v1/categories?select=id&name=eq.${encodeURIComponent(selectedCategory)}&limit=1`)
      : [];
    const results = await supabaseRequest("/rest/v1/rpc/search_procedures", {
      method: "POST",
      body: JSON.stringify({
        search_query: query,
        country_uuid: countryRows[0]?.id || null,
        category_uuid: categoryRows[0]?.id || null,
        result_limit: 20,
      }),
    });
    if (Array.isArray(results)) {
      const countryName = country?.name;
      if (results.length) {
        procedureGrid.innerHTML = results.map((result) => `
          <article class="procedure-card">
              <button class="procedure-open" type="button" data-procedure-id="${result.id}" data-procedure-title="${escapeHtml(result.title)}">
              <span class="procedure-icon" aria-hidden="true">▤</span>
              <p class="procedure-category">${escapeHtml(result.category_name || "Démarche")}</p>
              <h3>${escapeHtml(result.title)}</h3>
              <div class="procedure-foot"><span>${escapeHtml(result.country_name || countryName || "")}</span><span class="status-pill">Guide vérifié</span></div>
            </button>
          </article>`).join("");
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
  } catch (error) {
    console.error("La recherche a abouti, mais son historique n'a pas été enregistré.", error);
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
      ? favorites.map((item) => `<span>${escapeHtml(item.procedures?.title || "Démarche")} <button type="button" data-remove-favorite="${item.procedure_id}">Retirer</button></span>`).join("")
      : "Aucun favori enregistré.";
    const reminders = await supabaseRequest("/rest/v1/user_reminders?select=id,title,due_at,completed&order=due_at.asc");
    document.querySelector("#reminder-list").innerHTML = reminders.length
      ? reminders.map((item) => `<span>${item.completed ? "✓ " : ""}${escapeHtml(item.title)} — ${item.due_at ? new Date(item.due_at).toLocaleDateString("fr-FR") : "Date à confirmer"} <button type="button" data-toggle-reminder="${item.id}" data-completed="${item.completed}">${item.completed ? "Réouvrir" : "Terminé"}</button><button type="button" data-delete-reminder="${item.id}">Supprimer</button></span>`).join("")
      : "Aucun rappel enregistré.";
    const dossiers = await supabaseRequest("/rest/v1/user_dossiers?select=id,title,notes&order=created_at.desc");
    document.querySelector("#dossier-list").innerHTML = dossiers.length
      ? dossiers.map((item) => `<span><strong>${escapeHtml(item.title)}</strong>${item.notes ? ` — ${escapeHtml(item.notes)}` : ""} <button type="button" data-delete-dossier="${item.id}">Supprimer</button></span>`).join("")
      : "Aucun dossier personnel.";
    const notifications = await supabaseRequest("/rest/v1/notifications?select=id,title,body,read_at&order=created_at.desc&limit=10");
    document.querySelector("#notification-list").innerHTML = notifications.length
      ? notifications.map((item) => `<span>${item.read_at ? "" : "• "}${escapeHtml(item.title)}${item.body ? ` — ${escapeHtml(item.body)}` : ""} ${item.read_at ? "" : `<button type="button" data-read-notification="${item.id}">Marquer comme lue</button>`}</span>`).join("")
      : "Aucune notification.";
  } catch (error) {
    console.error("Chargement de l’espace personnel incomplet.", error);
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

async function openProcedureDetail(button) {
  const title = button.dataset.procedureTitle || button.querySelector("h3")?.textContent || "Démarche";
  const country = countries.find((item) => item.code === selectedCountry);
  const procedureId = button.dataset.procedureId;
  const field = (value) => value?.trim()
    ? escapeHtml(value)
    : "<strong>Information à vérifier</strong>";
  const renderGuide = (procedure, faqs = []) => {
    const steps = procedure.procedure_steps || [];
    const documents = procedure.required_documents || [];
    const linkedSources = (procedure.procedure_sources || [])
      .map((item) => item.source)
      .filter(Boolean);
    const sourceList = linkedSources.length
      ? `<ul>${linkedSources.map((source) => {
        const href = /^https:\/\//.test(source.url || "") ? escapeHtml(source.url) : "";
        return `<li>${href ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a>` : escapeHtml(source.title)} — vérifiée le ${field(source.verified_at)}</li>`;
      }).join("")}</ul>`
      : "<strong>Information à vérifier</strong>";
    const institution = procedure.institutions;
    const institutionDetails = institution
      ? `<p>${escapeHtml(institution.name)}<br>${field(institution.address)}<br>${field(institution.phone)}<br>${field(institution.email)}<br>${institution.website_url && /^https:\/\//.test(institution.website_url) ? `<a href="${escapeHtml(institution.website_url)}" target="_blank" rel="noopener noreferrer">Site officiel</a>` : "<strong>Information à vérifier</strong>"}</p>`
      : "<strong>Information à vérifier</strong>";
    return `
      <p class="eyebrow">${escapeHtml(procedure.countries?.name || country?.name || "")}</p>
      <h2 id="procedure-title">${escapeHtml(procedure.title)}</h2>
      <p class="verification-banner">Guide publié avec référence officielle vérifiée. Vérifiez à nouveau les informations auprès de l’administration compétente avant paiement ou déplacement.</p>
      <section><h3>Catégorie</h3><p>${field(procedure.categories?.name)}</p></section>
      <section><h3>Description</h3><p>${field(procedure.description)}</p></section>
      <section><h3>Personnes concernées et conditions d’éligibilité</h3><p>${field(procedure.eligibility)}</p></section>
      <section><h3>Documents nécessaires</h3>${documents.length ? `<ul>${documents.sort((a, b) => a.position - b.position).map((document) => `<li>${escapeHtml(document.name)}${document.details ? ` — ${escapeHtml(document.details)}` : ""}${document.required ? "" : " (facultatif)"}</li>`).join("")}</ul>` : "<p><strong>Information à vérifier</strong></p>"}</section>
      <section><h3>Étapes à suivre</h3>${steps.length ? `<ol>${steps.sort((a, b) => a.position - b.position).map((step) => `<li><strong>${escapeHtml(step.title)}</strong><br>${escapeHtml(step.content)}</li>`).join("")}</ol>` : "<p><strong>Information à vérifier</strong></p>"}</section>
      <section><h3>Administration compétente et coordonnées</h3>${institutionDetails}</section>
      <section><h3>Frais administratifs</h3><p>${field(procedure.fees)}</p></section>
      <section><h3>Délai officiel</h3><p>${field(procedure.processing_time)}</p></section>
      <section><h3>Moyens de paiement officiels</h3><p>${field(procedure.payment_methods)}</p></section>
      <section><h3>Sources officielles</h3>${sourceList}</section>
      <section><h3>Dernière vérification de la fiche</h3><p>${field(procedure.last_verified_at)}</p></section>
      <section><h3>Questions fréquentes</h3>${faqs.length ? `<ul>${faqs.map((faq) => `<li><strong>${escapeHtml(faq.question)}</strong><br>${escapeHtml(faq.answer)}</li>`).join("")}</ul>` : "<p>Les réponses publiées figurent sur cette page lorsqu’elles sont disponibles.</p>"}</section>
      <div class="procedure-actions">
        <button type="button" class="button button-primary" id="print-procedure">Télécharger ou imprimer en PDF</button>
        <button type="button" class="button button-light" id="favorite-procedure">Ajouter aux favoris</button>
      </div>`;
  };
  const renderDraft = (message) => `
    <p class="eyebrow">${escapeHtml(country?.name || "")}</p>
    <h2 id="procedure-title">${escapeHtml(title)}</h2>
    <p class="verification-banner"><strong>Information à vérifier</strong> — ${escapeHtml(message)}</p>
    <section><h3>Description, conditions, documents et étapes</h3><p>Fiche en préparation. Ces informations seront ajoutées après confirmation par les sources officielles.</p></section>
    <section><h3>Administration, coordonnées, frais, délais et paiement</h3><p><strong>Information à vérifier</strong></p></section>
    <section><h3>Sources officielles et dernière vérification</h3><p><strong>Information à vérifier</strong></p></section>
    <div class="procedure-actions">
      <button type="button" class="button button-primary" id="print-procedure">Télécharger ou imprimer en PDF</button>
      <button type="button" class="button button-light" id="favorite-procedure">Ajouter aux favoris</button>
    </div>`;
  procedureDetail.innerHTML = `<p role="status">Chargement du guide…</p>`;
  procedureDialog.showModal();
  if (procedureId && supabaseEnabled()) {
    try {
      const rows = await supabaseRequest(`/rest/v1/procedures?id=eq.${encodeURIComponent(procedureId)}&status=eq.published&select=title,description,eligibility,fees,processing_time,payment_methods,last_verified_at,countries(name),categories(name),institutions(name,address,phone,email,website_url),procedure_steps(position,title,content),required_documents(position,name,details,required),procedure_sources(source:official_sources(title,url,verified_at))`);
      if (!rows.length) throw new Error("Cette fiche n’est plus publiée ou n’est pas accessible.");
      const procedure = rows[0];
      procedureDetail.innerHTML = renderGuide(procedure);
      try {
        const faqs = await supabaseRequest(`/rest/v1/faqs?select=question,answer&procedure_id=eq.${encodeURIComponent(procedureId)}&active=eq.true`);
        procedureDetail.innerHTML = renderGuide(procedure, faqs);
      } catch (error) {
        console.error("Impossible de charger les questions fréquentes de cette démarche.", error);
      }
    } catch (error) {
      console.error("Impossible de charger les détails vérifiés de la démarche.", error);
      procedureDetail.innerHTML = renderDraft(error.message);
    }
  } else {
    procedureDetail.innerHTML = renderDraft("aucune donnée administrative n'a été confirmée pour cette fiche.");
  }
  procedureDetail.querySelector("#print-procedure").addEventListener("click", () => window.print());
  procedureDetail.querySelector("#favorite-procedure").addEventListener("click", async () => {
    if (!authSession) {
      procedureDialog.close();
      accountDialog.showModal();
      showToast("Connectez-vous pour enregistrer cette démarche.");
      return;
    }
    const procedureId = button.dataset.procedureId;
    if (!procedureId) {
      showToast("Cette fiche de démonstration n'est pas encore publiée dans la base de données.");
      return;
    }
    try {
      await supabaseRequest("/rest/v1/favorites", {
        method: "POST",
        headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
        body: JSON.stringify({ procedure_id: procedureId }),
      });
      await loadPersonalData();
      showToast("Démarche ajoutée à vos favoris.");
    } catch (error) {
      showToast(error.message);
    }
  });
}
procedureGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".procedure-open");
  if (button) openProcedureDetail(button);
});

document.querySelector("#reminder-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!authSession) return showToast("Connectez-vous pour enregistrer un rappel.");
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  data.due_at = data.due_at ? new Date(`${data.due_at}T12:00:00`).toISOString() : null;
  try {
    await supabaseRequest("/rest/v1/user_reminders", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(data),
    });
    form.reset();
    await loadPersonalData();
    showToast("Rappel enregistré.");
  } catch (error) {
    showToast(error.message);
  }
});

document.querySelector("#dossier-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!authSession) return showToast("Connectez-vous pour créer un dossier.");
  const data = Object.fromEntries(new FormData(event.currentTarget));
  try {
    await supabaseRequest("/rest/v1/user_dossiers", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(data),
    });
    event.currentTarget.reset();
    await loadPersonalData();
    showToast("Dossier créé.");
  } catch (error) {
    showToast(error.message);
  }
});

document.querySelector("#profile-panel").addEventListener("click", async (event) => {
  const favoriteId = event.target.closest("[data-remove-favorite]")?.dataset.removeFavorite;
  const reminderId = event.target.closest("[data-toggle-reminder]")?.dataset.toggleReminder;
  const reminderDeleteId = event.target.closest("[data-delete-reminder]")?.dataset.deleteReminder;
  const dossierId = event.target.closest("[data-delete-dossier]")?.dataset.deleteDossier;
  const notificationId = event.target.closest("[data-read-notification]")?.dataset.readNotification;
  try {
    if (favoriteId) {
      await supabaseRequest(`/rest/v1/favorites?procedure_id=eq.${encodeURIComponent(favoriteId)}`, {
        method: "DELETE", headers: { Prefer: "return=minimal" },
      });
    } else if (reminderId) {
      const completed = event.target.closest("[data-toggle-reminder]").dataset.completed === "true";
      await supabaseRequest(`/rest/v1/user_reminders?id=eq.${encodeURIComponent(reminderId)}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ completed: !completed }),
      });
    } else if (reminderDeleteId) {
      await supabaseRequest(`/rest/v1/user_reminders?id=eq.${encodeURIComponent(reminderDeleteId)}`, {
        method: "DELETE", headers: { Prefer: "return=minimal" },
      });
    } else if (dossierId) {
      await supabaseRequest(`/rest/v1/user_dossiers?id=eq.${encodeURIComponent(dossierId)}`, {
        method: "DELETE", headers: { Prefer: "return=minimal" },
      });
    } else if (notificationId) {
      await supabaseRequest(`/rest/v1/notifications?id=eq.${encodeURIComponent(notificationId)}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ read_at: new Date().toISOString() }),
      });
    } else {
      return;
    }
    await loadPersonalData();
  } catch (error) {
    showToast(error.message);
  }
});

document.querySelector("#delete-account").addEventListener("click", async () => {
  if (!window.confirm("Supprimer définitivement votre compte AFROGUIDE ?")) return;
  try {
    await supabaseRequest("/functions/v1/delete-account", { method: "POST", body: "{}" });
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

if ("serviceWorker" in navigator && location.protocol !== "file:" && !nativePlugins?.isNativePlatform()) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Impossible d'enregistrer le service worker AFROGUIDE.", error);
    });
  });
}

const offlineNotice = document.querySelector("#offline-notice");
function updateConnectionStatus(connected) {
  offlineNotice.hidden = connected;
}
window.addEventListener("online", () => updateConnectionStatus(true));
window.addEventListener("offline", () => updateConnectionStatus(false));
updateConnectionStatus(navigator.onLine);

let installPrompt;
const installButton = document.querySelector("#pwa-install");
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});
window.addEventListener("appinstalled", () => {
  installButton.hidden = true;
  showToast("AFROGUIDE a été installée sur cet appareil.");
});

if (nativePlugins?.Network) {
  nativePlugins.Network.getStatus().then(({ connected }) => updateConnectionStatus(connected))
    .catch((error) => console.error("État réseau natif indisponible.", error));
  nativePlugins.Network.addListener("networkStatusChange", ({ connected }) => updateConnectionStatus(connected))
    .catch((error) => console.error("Impossible d'écouter l'état réseau natif.", error));
}
if (nativePlugins?.isNativePlatform() && nativePlugins.StatusBar) {
  nativePlugins.StatusBar.setBackgroundColor({ color: "#123B32" })
    .catch((error) => console.error("Impossible de régler la barre d'état Android.", error));
}
if (nativePlugins?.App) {
  nativePlugins.App.addListener("backButton", ({ canGoBack }) => {
    const openDialog = document.querySelector("dialog[open]");
    if (openDialog) openDialog.close();
    else if (location.hash) history.back();
    else if (canGoBack) history.back();
  }).catch((error) => console.error("Impossible d'installer la navigation retour Android.", error));
}

document.addEventListener("click", async (event) => {
  const link = event.target.closest('a[target="_blank"][href^="http"]');
  if (!link || !nativePlugins?.isNativePlatform() || !nativePlugins?.Browser) return;
  event.preventDefault();
  try {
    await nativePlugins.Browser.open({ url: link.href });
  } catch (error) {
    console.error("Impossible d'ouvrir le lien externe.", error);
    window.open(link.href, "_blank", "noopener,noreferrer");
  }
});

document.querySelector("#enable-notifications").addEventListener("click", async () => {
  if (!authSession) {
    accountDialog.showModal();
    showToast("Connectez-vous pour activer les notifications.");
    return;
  }
  const push = nativePlugins?.PushNotifications;
  if (!nativePlugins?.isNativePlatform() || !push) {
    showToast("Les notifications push nécessitent l'application native et une configuration serveur.");
    return;
  }
  try {
    push.addListener("registration", async ({ value }) => {
      await supabaseRequest("/rest/v1/notification_devices", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: authSession.user.id, token: value, platform: "android" }),
      });
      showToast("Cet appareil est enregistré pour les notifications.");
    });
    push.addListener("registrationError", (error) => {
      console.error("Échec d'enregistrement push.", error);
      showToast("L'enregistrement push a échoué. Vérifiez la configuration Firebase.");
    });
    const permission = await push.requestPermissions();
    if (permission.receive !== "granted") {
      showToast("Autorisation de notification refusée.");
      return;
    }
    await push.register();
  } catch (error) {
    showToast(`Notifications indisponibles : ${error.message}`);
  }
});
