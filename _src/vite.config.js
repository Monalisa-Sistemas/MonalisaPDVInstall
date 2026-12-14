import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    outDir: "../demo",
    emptyOutDir: true,
    rolldownOptions: { input: ["index.html", "loja.html"] },
  },
});
