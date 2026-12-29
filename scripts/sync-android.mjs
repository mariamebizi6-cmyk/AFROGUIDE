import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const capacitorCli = resolve(root, "node_modules/@capacitor/cli/bin/capacitor");
execFileSync(process.execPath, [capacitorCli, "sync", "android"], {
  cwd: root,
  stdio: "inherit",
});
