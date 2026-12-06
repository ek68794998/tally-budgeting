import pluginReactHooks from "eslint-plugin-react-hooks";

/**
 * A custom ESLint configuration for React Hooks.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const eslintConfigReactHooks = [
  {
    plugins: {
      "react-hooks": pluginReactHooks,
    },
    rules: {
      ...pluginReactHooks.configs.recommended.rules,
      "react/react-in-jsx-scope": "off",
    },
    // TODO: Restore "detect" once eslint-plugin-react supports ESLint 10; its detection calls the removed `context.getFilename()`.
    settings: { react: { version: "19.1" } },
  },
];
