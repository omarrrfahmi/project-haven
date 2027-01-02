import { defineConfig } from "vite";
export default defineConfig({
  clearScreen: false,
  server: { port: 1420, strictPort: true, fs: { allow: ["../.."] } },
  build: { target: "es2022", sourcemap: false, chunkSizeWarningLimit: 1500 },
  envPrefix: ["VITE_", "TAURI_ENV_"],
});
