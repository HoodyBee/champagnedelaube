import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Application statique : aucune dépendance à un serveur Node en production.
// Les routes utilisent le hash (#/...) : pas de réécriture nécessaire chez l'hébergeur.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  server: { host: true, port: 5173 },
  build: { target: "es2022", sourcemap: false },
  test: { environment: "jsdom", include: ["src/**/*.test.ts", "src/**/*.test.tsx"] },
});
