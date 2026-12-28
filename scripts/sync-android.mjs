import { cp, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const destination = resolve(root, "android/app/src/main/assets/www");
const files = ["index.html", "styles.css", "app.js", "manifest.webmanifest", "sw.js", "supabase-config.js"];

await mkdir(destination, { recursive: true });
for (const file of files) {
  await cp(resolve(root, file), resolve(destination, file));
}
const adminDestination = resolve(destination, "admin");
await mkdir(adminDestination, { recursive: true });
for (const file of ["index.html", "admin.css", "admin.js"]) {
  await cp(resolve(root, "admin", file), resolve(adminDestination, file));
}
console.log(`AFROGUIDE web assets copied to ${destination}`);
