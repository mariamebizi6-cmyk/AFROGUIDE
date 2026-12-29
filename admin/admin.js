const url = (window.AFROGUIDE_SUPABASE_URL || "").replace(/\/$/, "");
const key = window.AFROGUIDE_SUPABASE_ANON_KEY || "";
let session = null;
let adminRoles = [];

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
    adminRoles = await request("/rest/v1/rpc/get_my_roles", { method: "POST", body: "{}" });
    const isAdmin = adminRoles.some((item) => item.role_name !== "UTILISATEUR");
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

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = String(value ?? "");
  return element.innerHTML;
}

function row(title, status = "Publié", meta = "") {
  return `<div class="data-row"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(meta)}</span><span class="status">${escapeHtml(status)}</span></div>`;
}

function canPublish(countryId) {
  return adminRoles.some((role) =>
    (role.role_name === "MASTER" || role.role_name === "ADMINISTRATEUR GENERAL")
      ? role.country_id === null
      : role.role_name === "ADMINISTRATEUR DE PAYS" && role.country_id === countryId,
  );
}

async function loadDashboard() {
  try {
    const [procedures, countries, articles, institutions, sources, categories] = await Promise.all([
      request("/rest/v1/procedures?select=id,title,status,country_id&order=updated_at.desc"),
      request("/rest/v1/countries?select=id,name,active"),
      request("/rest/v1/articles?select=id,title,status,country_id&order=updated_at.desc"),
      request("/rest/v1/institutions?select=id,name,active"),
      request("/rest/v1/official_sources?select=id,title,url,verified_at,active"),
      request("/rest/v1/categories?select=id,name,slug,active"),
    ]);
    const loadOptional = async (path, label) => {
      try {
        return await request(path);
      } catch (error) {
        console.warn(`${label} inaccessible pour ce rôle.`, error);
        return null;
      }
    };
    const [reports, logs, users] = await Promise.all([
      loadOptional("/rest/v1/reports?select=id,status", "Signalements"),
      loadOptional("/rest/v1/audit_logs?select=id,action,created_at&order=created_at.desc&limit=8", "Journaux"),
      loadOptional("/rest/v1/users_profiles?select=user_id,display_name,locale", "Utilisateurs"),
    ]);
    document.querySelector("#metric-procedures").textContent = procedures.length;
    document.querySelector("#metric-countries").textContent = countries.filter((item) => item.active).length;
    document.querySelector("#metric-articles").textContent = articles.filter((item) => item.status === "published").length;
    document.querySelector("#metric-pending").textContent = procedures.filter((item) => item.status === "pending").length;
    document.querySelector("#metric-reports").textContent = reports ? reports.filter((item) => item.status === "open").length : "—";
    document.querySelector("#metric-users").textContent = users ? users.length : "—";
    document.querySelector("#recent-activity").innerHTML = logs?.length
      ? logs.map((item) => row(item.action, "Journal", new Date(item.created_at).toLocaleDateString("fr-FR"))).join("")
      : logs === null ? "Accès réservé au MASTER." : "Aucune activité enregistrée.";
    document.querySelector("#procedure-admin-list").innerHTML = procedures.length
      ? procedures.map((item) => `${row(item.title, item.status)}<div class="row-actions">${item.status !== "published" ? `${canPublish(item.country_id) ? `<button type="button" data-publish-procedure="${item.id}">Publier après contrôle</button>` : ""}<button type="button" data-delete-procedure="${item.id}">Supprimer</button>` : `<button type="button" data-unpublish-procedure="${item.id}">Dépublier</button>`}</div>`).join("")
      : "Aucune démarche.";
    document.querySelector("#country-admin-list").innerHTML = countries.length
      ? countries.map((item) => row(item.name, item.active ? "Actif" : "Inactif")).join("") : "Aucun pays.";
    document.querySelector("#article-admin-list").innerHTML = articles.length
      ? articles.map((item) => `${row(item.title, item.status)}<div class="row-actions">${item.status !== "published" ? `${canPublish(item.country_id) ? `<button type="button" data-publish-article="${item.id}">Publier après contrôle</button>` : ""}<button type="button" data-delete-article="${item.id}">Supprimer</button>` : `<button type="button" data-unpublish-article="${item.id}">Dépublier</button>`}</div>`).join("")
      : "Aucune actualité.";
    document.querySelector("#institution-admin-list").innerHTML = institutions.length
      ? institutions.map((item) => row(item.name, item.active ? "Actif" : "Inactif")).join("") : "Aucune institution.";
    document.querySelector("#user-admin-list").innerHTML = users === null
      ? "Accès réservé au MASTER et à l’administrateur général."
      : users.length ? users.map((item) => row(item.display_name || "Utilisateur", item.locale)).join("") : "Aucun utilisateur.";
    document.querySelector("#source-admin-list").innerHTML = sources.length
      ? sources.map((item) => row(item.title, item.active ? "Actif" : "Inactif", item.verified_at || "Non vérifiée")).join("") : "Aucune source.";
    document.querySelector("#category-admin-list").innerHTML = categories.length
      ? categories.map((item) => row(item.name, item.active ? "Active" : "Inactive", item.slug)).join("") : "Aucune catégorie.";
    document.querySelector("#report-admin-list").innerHTML = reports === null
      ? "Accès réservé aux rôles de modération."
      : reports.length ? reports.map((item) => row("Signalement", item.status)).join("") : "Aucun signalement.";
    document.querySelector("#log-admin-list").innerHTML = logs === null
      ? "Accès réservé au MASTER."
      : logs.length ? logs.map((item) => row(item.action, "Journal", new Date(item.created_at).toLocaleDateString("fr-FR"))).join("") : "Aucun journal.";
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
dashboard.addEventListener("click", async (event) => {
  const action = event.target.closest("[data-publish-procedure], [data-unpublish-procedure], [data-delete-procedure], [data-publish-article], [data-unpublish-article], [data-delete-article]");
  if (!action) return;
  const dataset = action.dataset;
  const procedureId = dataset.publishProcedure || dataset.unpublishProcedure || dataset.deleteProcedure;
  const articleId = dataset.publishArticle || dataset.unpublishArticle || dataset.deleteArticle;
  const isDelete = Boolean(dataset.deleteProcedure || dataset.deleteArticle);
  if (isDelete && !window.confirm("Supprimer définitivement cet élément ?")) return;
  const table = procedureId ? "procedures" : "articles";
  const id = procedureId || articleId;
  const filter = `${table === "procedures" ? "procedures" : "articles"}?id=eq.${encodeURIComponent(id)}`;
  const isPublish = Boolean(dataset.publishProcedure || dataset.publishArticle);
  try {
    if (isDelete) {
      await request(`/rest/v1/${filter}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
    } else {
      const patch = isPublish
        ? { status: "published", ...(procedureId ? { last_verified_at: new Date().toISOString().slice(0, 10) } : { published_at: new Date().toISOString() }) }
        : { status: "unpublished" };
      await request(`/rest/v1/${filter}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(patch),
      });
    }
    await loadDashboard();
  } catch (error) {
    alert(error.message);
  }
});

async function openEditor(action) {
  editorForm.dataset.entity = action;
  if (action === "country") {
    editorTitle.textContent = "Ajouter un pays";
    editorForm.innerHTML = `
      <label>Code ISO à deux lettres<input name="code" maxlength="2" required></label>
      <label>Nom du pays<input name="name" required></label>
      <label>Drapeau ou emoji<input name="flag"></label>
      <label><input name="active" type="checkbox" checked> Pays actif</label>
      <button type="submit">Ajouter le pays</button>`;
  } else if (action === "category") {
    editorTitle.textContent = "Ajouter une catégorie";
    editorForm.innerHTML = `
      <label>Nom<input name="name" required></label>
      <label>Slug<input name="slug" pattern="[a-z0-9-]+" required></label>
      <label>Icône décorative<input name="icon" maxlength="12"></label>
      <button type="submit">Ajouter la catégorie</button>`;
  } else if (action === "institution") {
    const countries = await request("/rest/v1/countries?select=id,name,active&active=eq.true");
    editorTitle.textContent = "Ajouter une institution";
    editorForm.innerHTML = `
      <label>Pays<select name="country_id" required>${countries.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label>Nom<input name="name" required></label>
      <label>Adresse officielle<input name="address"></label>
      <label>Téléphone<input name="phone" type="tel"></label>
      <label>E-mail<input name="email" type="email"></label>
      <label>Site officiel<input name="website_url" type="url"></label>
      <button type="submit">Ajouter l’institution</button>`;
  } else if (action === "source") {
    const countries = await request("/rest/v1/countries?select=id,name,active&active=eq.true");
    editorTitle.textContent = "Ajouter une source officielle";
    editorForm.innerHTML = `
      <label>Pays<select name="country_id"><option value="">Source générale</option>${countries.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label>Titre officiel<input name="title" required></label>
      <label>URL HTTPS<input name="url" type="url" pattern="https://.*" required></label>
      <label>Date de vérification<input name="verified_at" type="date"></label>
      <label><input name="active" type="checkbox"> Source active (après vérification)</label>
      <button type="submit">Enregistrer la source</button>`;
  } else if (action === "article") {
    const [countries, sources] = await Promise.all([
      request("/rest/v1/countries?select=id,name,active&active=eq.true"),
      request("/rest/v1/official_sources?select=id,title,url,country_id&active=eq.true&verified_at=not.is.null"),
    ]);
    editorTitle.textContent = "Ajouter une actualité";
    editorForm.innerHTML = `
      <label>Pays<select name="country_id"><option value="">Générale</option>${countries.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label>Titre<input name="title" required></label>
      <label>Résumé<textarea name="summary"></textarea></label>
      <label>Contenu<textarea name="body" required></textarea></label>
      <label>Source vérifiée<select name="source_id"><option value="">À vérifier (brouillon seulement)</option>${sources.map((item) => `<option value="${item.id}" data-title="${escapeHtml(item.title)}" data-url="${escapeHtml(item.url)}" data-country="${item.country_id || ""}">${escapeHtml(item.title)}</option>`).join("")}</select></label>
      <label>Statut<select name="status"><option value="draft">Brouillon</option><option value="pending">En attente</option><option value="published">Publié (source vérifiée requise)</option></select></label>
      <button type="submit">Enregistrer l'actualité</button>`;
    editorForm.elements.country_id.addEventListener("change", () => filterSources(editorForm.elements.country_id.value));
  } else {
    const [countries, categories, sources] = await Promise.all([
      request("/rest/v1/countries?select=id,name,active&active=eq.true"),
      request("/rest/v1/categories?select=id,name,active&active=eq.true"),
      request("/rest/v1/official_sources?select=id,title,country_id&active=eq.true&verified_at=not.is.null"),
    ]);
    editorTitle.textContent = "Ajouter une démarche";
    editorForm.innerHTML = `
      <label>Pays<select name="country_id" required>${countries.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label>Catégorie<select name="category_id" required>${categories.map((item) => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label>Titre<input name="title" required></label>
      <label>Slug<input name="slug" pattern="[a-z0-9-]+" required></label>
      <label>Description<textarea name="description" required></textarea></label>
      <label>Première étape — titre<input name="step_title" required></label>
      <label>Première étape — détails<textarea name="step_content" required></textarea></label>
      <label>Source vérifiée<select name="source_id"><option value="">À vérifier (brouillon seulement)</option>${sources.map((item) => `<option value="${item.id}" data-country="${item.country_id || ""}">${escapeHtml(item.title)}</option>`).join("")}</select></label>
      <label>Statut<select name="status"><option value="draft">Brouillon</option><option value="pending">Soumettre pour validation</option></select></label>
      <button type="submit">Créer la démarche</button>`;
    editorForm.elements.country_id.addEventListener("change", () => filterSources(editorForm.elements.country_id.value));
  }
  editor.showModal();
}

function filterSources(countryId) {
  const sourceSelect = editorForm.elements.source_id;
  [...sourceSelect.options].forEach((option, index) => {
    option.hidden = index > 0 && (option.dataset.country || "") !== countryId;
  });
  if (sourceSelect.selectedOptions[0]?.hidden) sourceSelect.value = "";
}

editorForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(editorForm));
  const entity = editorForm.dataset.entity;
  const selectedSource = editorForm.elements.source_id?.selectedOptions[0];
  if (entity === "country") data.code = data.code.toUpperCase();
  if (entity === "country" || entity === "source") data.active = Boolean(editorForm.elements.active.checked);
  if (entity === "source") data.country_id = data.country_id || null;
  if (entity === "article") {
    data.country_id = data.country_id || null;
    data.source_name = selectedSource?.dataset.title || null;
    data.source_url = selectedSource?.dataset.url || null;
    delete data.source_id;
  }
  if (entity === "procedure") {
    const step = { title: data.step_title, content: data.step_content, position: 1 };
    const sourceId = data.source_id;
    delete data.step_title;
    delete data.step_content;
    delete data.source_id;
    data.created_by = session.user.id;
    try {
      const created = await request("/rest/v1/procedures", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(data),
      });
      const procedureId = created[0].id;
      await request("/rest/v1/procedure_steps", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ ...step, procedure_id: procedureId }),
      });
      if (sourceId) {
        await request("/rest/v1/procedure_sources", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ procedure_id: procedureId, source_id: sourceId }),
        });
      }
      editor.close();
      await loadDashboard();
      return;
    } catch (error) {
      alert(`Création partielle possible : vérifiez la liste des brouillons avant de réessayer. ${error.message}`);
      return;
    }
  }
  try {
    const tables = {
      country: "countries",
      category: "categories",
      institution: "institutions",
      source: "official_sources",
      article: "articles",
    };
    const path = `/rest/v1/${tables[entity]}`;
    await request(path, { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(data) });
    editor.close();
    await loadDashboard();
  } catch (error) {
    alert(error.message);
  }
});
