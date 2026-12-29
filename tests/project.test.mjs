import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("public site includes French SEO, PWA and user account entry points", async () => {
  const html = await read("index.html");
  assert.match(html, /<html lang="fr">/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /rel="manifest"/);
  assert.match(html, /id="open-account"/);
  assert.match(html, /id="offline-notice"/);
});

test("all launch countries, categories and no fabricated guide facts are represented", async () => {
  const source = await read("app.js");
  for (const code of ['"CI"', '"BF"', '"ML"', '"SN"', '"BJ"']) assert.ok(source.includes(code), code);
  assert.match(source, /Information à vérifier/);
  const schema = await read("supabase/migrations/202612280001_afroguide_core.sql");
  for (const table of ["countries", "regions", "cities", "categories", "procedures", "official_sources", "user_roles", "favorites", "notifications", "audit_logs"]) {
    assert.match(schema, new RegExp(`create table public\\.${table}\\b`));
  }
});

test("public Supabase config contains no service role key", async () => {
  const config = await read("supabase-config.js");
  assert.doesNotMatch(config, /window\.[A-Z0-9_]*(SERVICE_ROLE|SERVICE_KEY)\s*=/i);
});

test("Pages deploy publishes static build only and keeps verification before deployment", async () => {
  const workflow = await read(".github/workflows/pages.yml");
  assert.match(workflow, /npm test/);
  assert.match(workflow, /needs: verify/);
  assert.match(workflow, /path: dist/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
});

test("Android release signing is sourced from environment, not checked-in key material", async () => {
  const workflow = await read(".github/workflows/android.yml");
  const gitignore = await read(".gitignore");
  assert.match(workflow, /ANDROID_KEYSTORE_BASE64/);
  assert.match(gitignore, /\.jks/);
  assert.match(gitignore, /\.keystore/);
});

test("Capacitor targets the production build and includes the required native plugins", async () => {
  const config = await read("capacitor.config.json");
  const lock = await read("package-lock.json");
  assert.match(config, /"appId": "com\.afroguide\.app"/);
  assert.match(config, /"webDir": "dist"/);
  for (const plugin of ["@capacitor/app", "@capacitor/browser", "@capacitor/network", "@capacitor/push-notifications"]) {
    assert.ok(lock.includes(`"${plugin}"`), plugin);
  }
});

test("privacy and support pages are included in the static build", async () => {
  const build = await read("scripts/build.mjs");
  assert.match(build, /"privacy\.html"/);
  assert.match(build, /"support\.html"/);
  assert.match(build, /"404\.html"/);
});
