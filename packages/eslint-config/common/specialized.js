import jsdocPlugin from "eslint-plugin-jsdoc";
import perfectionistPlugin from "eslint-plugin-perfectionist";
import preferArrowPlugin from "eslint-plugin-prefer-arrow";
import sortDestructureKeysPlugin from "eslint-plugin-sort-destructure-keys";
import unicornPlugin from "eslint-plugin-unicorn";

/**
 * A custom ESLint configuration for specialized edge cases.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const eslintConfigSpecialized = [
  {
    plugins: {
      jsdoc: jsdocPlugin,
      perfectionist: perfectionistPlugin,
      "prefer-arrow": preferArrowPlugin,
      "sort-destructure-keys": sortDestructureKeysPlugin,
      unicorn: unicornPlugin,
    },
    rules: {
      "jsdoc/check-alignment": "error",
      "jsdoc/check-indentation": "error",
      "perfectionist/sort-interfaces": [
        "error",
        {
          ignoreCase: true,
          order: "asc",
          type: "natural",
        },
      ],
      "prefer-arrow/prefer-arrow-functions": "error",
      "sort-destructure-keys/sort-destructure-keys": [
        "error",
        {
          caseSensitive: false,
        },
      ],
      "unicorn/prefer-ternary": ["error", "only-single-line"],
    },
  },
];
