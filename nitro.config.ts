import { defineConfig } from "nitro";

export default defineConfig({
  serverDir: "./server",
  runtimeConfig: {
    adminEmail: "contact@easyrishtapk.com",
    adminPassword: "",
    adminSessionSecret: "",
  },
});
