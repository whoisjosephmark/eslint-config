import { createRequire } from "node:module"

import eslintConfigPrettier from "eslint-config-prettier"
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript"
import importX, { createNodeResolver } from "eslint-plugin-import-x"
import globals from "globals"
import { configs as tsConfigs } from "typescript-eslint"

const require = createRequire(import.meta.url)

// airbnb-base only ships legacy (eslintrc) configs, so we pull its rule sets in directly
// instead of going through FlatCompat, which was removed from ESLint itself in v10.
const airbnbRuleSets = [
  require("eslint-config-airbnb-base/rules/best-practices"),
  require("eslint-config-airbnb-base/rules/errors"),
  require("eslint-config-airbnb-base/rules/node"),
  require("eslint-config-airbnb-base/rules/style"),
  require("eslint-config-airbnb-base/rules/variables"),
  require("eslint-config-airbnb-base/rules/es6"),
  require("eslint-config-airbnb-base/rules/strict"),
].map(({ rules }) => rules)
const airbnbImportRules = require("eslint-config-airbnb-base/rules/imports").rules

/** @type {import("eslint").Linter.Config[]} */
export default [
  {
    name: "@josephmark/eslint-config:airbnb-base",
    rules: Object.assign({}, ...airbnbRuleSets),
  },
  ...tsConfigs.recommended,
  {
    name: "@josephmark/eslint-config:import",
    // eslint-plugin-import doesn't support ESLint 10, so we use the maintained eslint-plugin-import-x fork.
    // It's registered under the `import` namespace so existing `import/*` rule names and disable comments keep working.
    plugins: { import: importX },
    settings: {
      "import-x/extensions": [".ts", ".tsx", ".cts", ".mts", ".js", ".jsx", ".cjs", ".mjs"],
      "import-x/external-module-folders": ["node_modules", "node_modules/@types"],
      "import-x/parsers": {
        "@typescript-eslint/parser": [".ts", ".tsx", ".cts", ".mts"],
      },
      "import-x/resolver-next": [createTypeScriptImportResolver(), createNodeResolver()],
    },
    rules: {
      ...airbnbImportRules,
      // Typescript will manage named imports automatically
      "import/named": "off",
    },
  },
  eslintConfigPrettier,
  {
    name: "@josephmark/eslint-config:rules",
    rules: {
      // Node's ESM loader needs the extension on .mjs imports, so allow (and expect) it there
      "import/extensions": ["warn", "never", { mjs: "always" }],
      "import/no-named-as-default": "off",
      curly: ["error", "all"],
      "no-underscore-dangle": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-shadow": "off",
      "@typescript-eslint/no-shadow": "error",
      "@typescript-eslint/no-explicit-any": "off",
      camelcase: "off",
      "no-console": "off",
      "arrow-body-style": "off",
    },
  },
  {
    name: "@josephmark/eslint-config:import-order",
    rules: {
      "import/order": [
        "warn",
        {
          groups: ["builtin", "external", "internal", ["parent", "sibling", "index"], "object", "type"],
          pathGroups: [
            // Project-level vendor wrappers sit with external packages
            { pattern: "@/lib/**", group: "external", position: "after" },
            // Internal aliases: utils first
            { pattern: "@/utils/**", group: "internal", position: "before" },
          ],
          pathGroupsExcludedImportTypes: ["builtin"],
          alphabetize: { order: "asc", caseInsensitive: true },
          "newlines-between": "always",
        },
      ],
    },
  },
  {
    name: "@josephmark/eslint-config:global",
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
]
