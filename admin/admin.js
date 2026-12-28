const url = (window.AFROGUIDE_SUPABASE_URL || "").replace(/\/$/, "");
const key = window.AFROGUIDE_SUPABASE_ANON_KEY || "";
let session = null;

function enabled() {
  return /^https?:\/\//.test(url) && key.length > 0;
}

async function request(path, options = {}) {
  if (!enabled()) throw new Error("Configurez AFROGUIDE_SUPABASE_URL et AFROGUIDE_SUPABASE_ANON_KEY.");
  const response = await fetch(`${url}${path}`, {
    ...options,
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || body.error_description || `Erreur HTTP ${response.status}`);
  }
  return response.status === 204 ? null : response.json();
}

const loginForm = document.querySelector("#admin-login-form");
const loginSection = document.querySelector("#admin-login");
const dashboard = document.querySelector("#admin-dashboard");
const message = document.querySelector("#admin-message");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    session = await request("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email: loginForm.elements.email.value, password: loginForm.elements.password.value }),
    });
    const roles = await request("/rest/v1/user_roles?select=role_id,roles(name)");
    const isAdmin = roles.some((item) => item.roles?.name !== "UTILISATEUR");
    if (!isAdmin) {
      session = null;
      throw new Error("Ce compte ne possède aucun rôle administratif.");
    }
    document.querySelector("#admin-user").textContent = session.user.email;
    loginSection.hidden = true;
    dashboard.hidden = false;
    await loadDashboard();
  } catch (error) {
    message.textContent = error.message;
  }
});

document.querySelector("#admin-signout").addEventListener("click", () => location.reload());

document.querySelectorAll(".admin-nav").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".admin-nav").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".admin-panel").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`.admin-panel[data-panel="${button.dataset.panel}"]`)?.classList.add("active");
  });
});

async function countRows(table, filters = "") {
  const data = await request(`/rest/v1/${table}?select=id${filters}`);
  return data.length;
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = String(value ?? "");
  return element.innerHTML;
}

function row(title, status = "Publié", meta = "") {
  return `<div class="data-row"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(meta)}</span><span class="status">${escapeHtml(status)}</span></div>`;
}

async function loadDashboard() {
  try {
    const [procedures, countries, articles, reports, logs, institutions, users] = await Promise.all([
      request("/rest/v1/procedures?select=id,title,status&order=updated_at.desc"),
      request("/rest/v1/countries?select=id,name,active"),
      request("/rest/v1/articles?select=id,title,status&order=updated_at.desc"),
      request("/rest/v1/reports?select=id,status"),
      request("/rest/v1/audit_logs?select=id,action,created_at&order=created_at.desc&limit=8"),
      request("/rest/v1/institutions?select=id,name,active"),
      request("/rest/v1/users_profiles?select=user_id,display_name,locale"),
    ]);
    document.querySelector("#metric-procedures").textContent = procedures.length;
    document.querySelector("#metric-countries").textContent = countries.filter((item) => item.active).length;
    document.querySelector("#metric-articles").textContent = articles.filter((item) => item.status === "published").length;
    document.querySelector("#metric-pending").textContent = procedures.filter((item) => item.status === "pending").length;
    document.querySelector("#metric-reports").textContent = reports.filter((item) => item.status === "open").length;
    document.querySelector("#metric-users").textContent = users.length;
    document.querySelector("#recent-activity").innerHTML = logs.length
      ? logs.map((item) => row(item.action, "Journal", new Date(item.created_at).toLocaleDateString("fr-FR"))).join("")
      : "Aucune activité enregistrée.";
    document.querySelector("#procedure-admin-list").innerHTML = procedures.length
      ? procedures.map((item) => row(item.title, item.status)).join("") : "Aucune démarche.";
    document.querySelector("#country-admin-list").innerHTML = countries.length
      ? countries.map((item) => row(item.name, item.active ? "Actif" : "Inactif")).join("") : "Aucun pays.";
    document.querySelector("#article-admin-list").innerHTML = articles.length
      ? articles.map((item) => row(item.title, item.status)).join("") : "Aucune actualité.";
    document.querySelector("#institution-admin-list").innerHTML = institutions.length
      ? institutions.map((item) => row(item.name, item.active ? "Actif" : "Inactif")).join("") : "Aucune institution.";
    document.querySelector("#user-admin-list").innerHTML = users.length
      ? users.map((item) => row(item.display_name || "Utilisateur", item.locale)).join("") : "Aucun utilisateur.";
    document.querySelector("#report-admin-list").innerHTML = reports.length
      ? reports.map((item) => row("Signalement", item.status)).join("") : "Aucun signalement.";
    document.querySelector("#log-admin-list").innerHTML = logs.length
      ? logs.map((item) => row(item.action, "Journal", new Date(item.created_at).toLocaleDateString("fr-FR"))).join("") : "Aucun journal.";
  } catch (error) {
    dashboard.querySelectorAll(".data-list, .data-table").forEach((element) => {
      element.textContent = error.message;
    });
  }
}

const editor = document.querySelector("#admin-editor");
const editorTitle = document.querySelector("#admin-editor-title");
const editorForm = document.querySelector("#admin-editor-form");
document.querySelectorAll("[data-action]").forEach((button) => {
  button.addEventListener("click", () => openEditor(button.dataset.action));
});
document.querySelector("#admin-editor .dialog-close").addEventListener("click", () => editor.close());

async function openEditor(action) {
  if (action === "country") {
    editorTitle.textContent = "Ajouter un pays";
    editorForm.innerHTML = `
      <label>Code ISO à deux lettres<input name="code" maxlength="2" required></label>
      <label>Nom du pays<input name="name" required></label>
      <label>Drapeau ou emoji<input name="flag"></label>
      <label><input name="active" type="checkbox" checked> Pays actif</label>
      <button type="submit">Ajouter le pays</button>`;
  } else if (action === "article") {
    editorTitle.textContent = "Ajouter une actualité";
    editorForm.innerHTML = `
      <label>Titre<input name="title" required></label>
      <label>Résumé<textarea name="summary"></textarea></label>
      <label>Contenu<textarea name="body" required></textarea></label>
      <label>Statut<select name="status"><option value="draft">Brouillon</option><option value="pending">En attente</option><option value="published">Publié</option></select></label>
      <button type="submit">Enregistrer l'actualité</button>`;
  } else {
    const [countries, categories] = await Promise.all([
      request("/rest/v1/countries?select=id,name,active&active=eq.true"),
      request("/rest/v1/categories?select=id,name,active&active=eq.true"),
    ]);
    editorTitle.textContent = "Ajouter une démarche";
    editorForm.innerHTML = `
      <label>Pays<select name="country_id" required>${countries.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label>Catégorie<select name="category_id" required>${categories.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label>Titre<input name="title" required></label>
      <label>Slug<input name="slug" pattern="[a-z0-9-]+" required></label>
      <label>Description<textarea name="description"></textarea></label>
      <label>Statut<select name="status"><option value="draft">Brouillon</option><option value="pending">En attente</option><option value="published">Publié</option></select></label>
      <button type="submit">Créer la démarche</button>`;
  }
  editor.showModal();
}

editorForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(editorForm));
  if (editorTitle.textContent === "Ajouter un pays") {
    data.code = data.code.toUpperCase();
    data.active = editorForm.elements.active.checked;
  }
  try {
    let path;
    if (editorTitle.textContent === "Ajouter un pays") path = "/rest/v1/countries";
    else if (editorTitle.textContent === "Ajouter une actualité") path = "/rest/v1/articles";
    else path = "/rest/v1/procedures";
    await request(path, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(data) });
    editor.close();
    await loadDashboard();
  } catch (error) {
    alert(error.message);
  }
});
