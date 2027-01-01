import js from "@eslint/js";
import prettier from "eslint-plugin-prettier/recommended";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["coverage", "dist"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  prettier,
  {
    files: ["src/**/*.{js,ts}"],
    languageOptions: { globals: globals.browser },
  },
  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      "prettier/prettier": ["error", { useTabs: false, tabWidth: 2, printWidth: 120 }],
      "no-console": "error",
      "no-constant-condition": "off",
      "@typescript-eslint/no-explicit-any": "off",
      // Mixins are declared as class + interface merging (see utils/mix.ts).
      "@typescript-eslint/no-unsafe-declaration-merging": "off",
      "@typescript-eslint/no-empty-object-type": ["error", { allowInterfaces: "with-single-extends" }],
      "simple-import-sort/imports": [
        "warn",
        {
          groups: [["^@?\\w"], ["^(game-engine)(/.*|$)"], ["^\\."], ["^\\u0000"]],
        },
      ],
    },
  },
  {
    files: ["vite.config.js", "eslint.config.js", "postcss.config.js"],
    languageOptions: { globals: globals.node },
  },
);
