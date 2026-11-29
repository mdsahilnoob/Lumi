// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*', 'android/*', 'ios/*'],
  },
  {
    // Jest setup and Node-side scripts run outside the React Native runtime.
    files: ['jest.setup.js', '__mocks__/**/*.js', 'plugins/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest,
      },
    },
  },
  {
    rules: {
      // React Native renders plain text, so HTML entity escaping does not apply.
      'react/no-unescaped-entities': 'off',
      // These rules come from the React Compiler-era hooks plugin and flag
      // pre-existing patterns. Keep them visible while they are fixed
      // incrementally rather than failing the whole lint run.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/static-components': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
    },
  },
]);
