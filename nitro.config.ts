import { defineConfig } from "nitro";

export default defineConfig({
  serverDir: "./server",
  runtimeConfig: {
    adminEmail: "contact@humraazapp.com",
    adminPassword: "",
    adminSessionSecret: "",
  },
});
