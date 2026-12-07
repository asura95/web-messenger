"use strict";

const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  {
    ignores: ["**/node_modules/**", "coverage/**"],
  },
  js.configs.recommended,

  // ── Backend (Node.js, CommonJS) ────────────────────────────────
  {
    files: ["backend/**/*.js", "eslint.config.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      eqeqeq: ["error", "always"],
      "prefer-const": "error",
      "no-var": "error",
    },
  },

  // ── Frontend (Browser, klassische Skripte) ─────────────────────
  {
    files: ["frontend/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        ...globals.browser,
        mqtt: "readonly",
        CryptoJS: "readonly",
      },
    },
    rules: {
      // Top-Level-Funktionen werden über onclick-Attribute im HTML aufgerufen
      "no-unused-vars": ["warn", { vars: "local", caughtErrors: "none" }],
      "prefer-const": "warn",
    },
  },
  {
    files: ["frontend/service-worker.js"],
    languageOptions: {
      globals: { ...globals.serviceworker },
    },
  },
];
