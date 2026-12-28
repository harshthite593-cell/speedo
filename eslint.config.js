import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";

const testGlobals = {
  describe: "readonly",
  it: "readonly",
  test: "readonly",
  expect: "readonly",
  vi: "readonly",
  beforeAll: "readonly",
  afterAll: "readonly",
  beforeEach: "readonly",
  afterEach: "readonly",
};

export default defineConfig([
  globalIgnores([
    "dist/**",
    "build/**",
    "coverage/**",
    ".firebase/**",
    ".wrangler/**",
    "node_modules/**",
  ]),
  {
    files: ["**/*.{js,jsx,cjs,mjs}"],
    extends: [
      js.configs.recommended,
      react.configs.flat.recommended,
      react.configs.flat["jsx-runtime"],
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
        ...testGlobals,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    settings: {
      react: { version: "detect" },
    },
    rules: {
      "no-unused-vars": [
        "error",
        {
          varsIgnorePattern: "^[A-Z_]",
          argsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "react/prop-types": "off",
      "react/no-unescaped-entities": "off",
    },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: {
      sourceType: "commonjs",
      globals: globals.node,
    },
  },
  {
    files: [
      "src/**/*Context.jsx",
      "src/contexts/*.js",
      "src/i18n.js",
      "src/i18nSupplemental.js",
      "src/i18nUi.js",
      "src/i18nAi.js",
      "src/i18nRideSafety.js",
      "src/i18nProgress.js",
      "src/contexts/BookingCelebrationContext.jsx",
      "src/services/*.js",
      "src/utils/*.js",
      "src/data/*.js",
      "src/test/**",
      "**/*.test.{js,jsx,cjs}",
      "vitest.rules.config.js",
    ],
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
]);
