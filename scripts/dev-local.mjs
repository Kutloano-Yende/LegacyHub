import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { getLocalSupabaseEnv } from "./local-supabase-env.mjs";

try {
  const localEnv = getLocalSupabaseEnv();
  const vite = resolve("node_modules/.bin/vite");
  const child = spawn(vite, ["--host", "127.0.0.1"], {
    cwd: process.cwd(),
    env: { ...process.env, ...localEnv },
    stdio: "inherit",
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
  }
  child.on("exit", (code) => process.exit(code ?? 0));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
