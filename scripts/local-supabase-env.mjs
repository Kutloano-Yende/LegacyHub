import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

function flatten(value, output = {}) {
  for (const [key, entry] of Object.entries(value ?? {})) {
    if (entry && typeof entry === "object") flatten(entry, output);
    else output[key.toUpperCase()] = entry;
  }
  return output;
}

export function getLocalSupabaseEnv() {
  const cli = resolve("node_modules/.bin/supabase");
  let raw;
  try {
    raw = execFileSync(cli, ["status", "-o", "json"], {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error("Local Supabase is not running. Start Docker, then run `npm run supabase:start`.");
  }

  const values = flatten(JSON.parse(raw));
  const url = values.API_URL ?? values.SUPABASE_URL;
  const key = values.PUBLISHABLE_KEY ?? values.ANON_KEY;
  if (!url || !key) throw new Error("Supabase is running, but its local API URL or publishable key could not be read.");

  return {
    VITE_SUPABASE_URL: String(url),
    VITE_SUPABASE_PUBLISHABLE_KEY: String(key),
  };
}
