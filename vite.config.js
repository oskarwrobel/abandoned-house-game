import { defineConfig } from "vite";

export default defineConfig({
  build: {
    // Game assets are imported with ?url and must stay files, as in the previous build.
    assetsInlineLimit: 0,
  },
});
