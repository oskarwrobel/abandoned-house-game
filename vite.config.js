import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import svgo from "vite-plugin-svgo";

export default defineConfig({
  plugins: [
    svgo({
      multipass: true,
      plugins: [
        {
          name: "preset-default",
          params: {
            overrides: {
              convertShapeToPath: false,
              collapseGroups: false,
            },
          },
        },
        {
          name: "prefixIds",
          params: {
            prefixIds: false,
            prefixClassNames: true,
          },
        },
      ],
    }),
  ],
  build: {
    // Game assets are imported with ?url and must stay files, as in the previous build.
    assetsInlineLimit: 0,
  },
  resolve: {
    alias: {
      "game-engine": fileURLToPath(new URL("./src/game-engine", import.meta.url)),
    },
  },
});
