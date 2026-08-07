import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDirectory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(rootDirectory, "./src") } },
  // Vite ignores PORT by default. Honouring it lets tooling assign a free port
  // instead of failing when 5173 is already taken.
  server: { port: Number(process.env.PORT) || 5173 },
});
