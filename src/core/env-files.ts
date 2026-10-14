// Loads .env.local / .env for scripts and tests (Next loads them itself for the app).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function loadEnvFiles(cwd = process.cwd()) {
  for (const name of [".env", ".env.local"]) {
    const p = join(cwd, name);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*(#.*)?$/.exec(line);
      if (!m || !m[1]) continue;
      const key = m[1];
      let value = m[2] ?? "";
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}
