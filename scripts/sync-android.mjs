import { cp, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const destination = resolve(root, "android/app/src/main/assets/www");
const files = ["index.html", "styles.css", "app.js", "manifest.webmanifest", "sw.js"];

await mkdir(destination, { recursive: true });
for (const file of files) {
  await cp(resolve(root, file), resolve(destination, file));
}
console.log(`AFROGUIDE web assets copied to ${destination}`);
