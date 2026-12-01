import { defineConfig } from "vite";
import dyadComponentTagger from "@dyad-sh/react-vite-component-tagger";
import react from "@vitejs/plugin-react-swc";
import path from "path";

import { nitro } from "nitro/vite";

export default defineConfig(() => {
  const capacitorBuild = process.env.CAPACITOR_BUILD === "true";

  return {
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [dyadComponentTagger(), react(), ...(capacitorBuild ? [] : [nitro()])],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    ...(capacitorBuild ? { build: { outDir: "dist" } } : {}),
  };
});
