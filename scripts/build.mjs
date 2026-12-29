import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { build as bundle } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "dist");
const siteUrl = (process.env.AFROGUIDE_PUBLIC_URL || "https://mariamebizi6-cmyk.github.io/AFROGUIDE")
  .replace(/\/+$/, "");
const customDomain = (process.env.AFROGUIDE_CUSTOM_DOMAIN || "").trim();
const parsedSiteUrl = new URL(siteUrl);
if (parsedSiteUrl.protocol !== "https:" || parsedSiteUrl.username || parsedSiteUrl.password) {
  throw new Error("AFROGUIDE_PUBLIC_URL doit être une URL HTTPS publique valide.");
}
const files = [
  "index.html",
  "styles.css",
  "app.js",
  "manifest.webmanifest",
  "sw.js",
  "404.html",
  "privacy.html",
  "support.html",
  "supabase-config.js",
  "robots.txt",
  "sitemap.xml",
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) {
  await cp(resolve(root, file), resolve(output, file));
}
for (const directory of ["admin", "assets"]) {
  await mkdir(resolve(output, directory), { recursive: true });
  await cp(resolve(root, directory), resolve(output, directory), { recursive: true });
}

const publicConfig = [
  "// Public frontend configuration. Supabase service_role must never be exposed here.",
  `window.AFROGUIDE_SUPABASE_URL = ${JSON.stringify(process.env.AFROGUIDE_SUPABASE_URL || "")};`,
  `window.AFROGUIDE_SUPABASE_ANON_KEY = ${JSON.stringify(process.env.AFROGUIDE_SUPABASE_ANON_KEY || "")};`,
  "",
].join("\n");
await writeFile(resolve(output, "supabase-config.js"), publicConfig, { mode: 0o644 });
if (customDomain) {
  if (/[/:\\\s]/.test(customDomain)) throw new Error("AFROGUIDE_CUSTOM_DOMAIN doit être un nom de domaine sans protocole ni chemin.");
  if (parsedSiteUrl.hostname.toLowerCase() !== customDomain.toLowerCase()) {
    throw new Error("AFROGUIDE_PUBLIC_URL doit pointer vers AFROGUIDE_CUSTOM_DOMAIN.");
  }
  await writeFile(resolve(output, "CNAME"), `${customDomain}\n`);
}
await bundle({
  entryPoints: [resolve(root, "native-plugins.js")],
  outfile: resolve(output, "native-plugins.js"),
  bundle: true,
  format: "iife",
  target: ["es2020"],
});

const html = await readFile(resolve(output, "index.html"), "utf8");
if (!html.includes('name="description"') || !html.includes('rel="manifest"')) {
  throw new Error("Production entry page is missing required SEO/PWA metadata.");
}
await writeFile(resolve(output, "index.html"), html.replaceAll("__AFROGUIDE_SITE_URL__", siteUrl));
for (const file of ["robots.txt", "sitemap.xml"]) {
  const content = await readFile(resolve(output, file), "utf8");
  await writeFile(resolve(output, file), content.replaceAll("https://mariamebizi6-cmyk.github.io/AFROGUIDE", siteUrl).replaceAll("__AFROGUIDE_SITE_URL__", siteUrl));
}
console.log(`AFROGUIDE production frontend built at ${output}`);
