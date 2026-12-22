/**
 * @fileoverview Minimal ESLint flat config that enables ONLY the local
 * `encodex/require-jsdoc` rule, used by `npm run lint:jsdoc`.
 *
 * The rule needs to know which lines a change added, which the runner script
 * (`scripts/lint-jsdoc-diff.mjs`) passes through the
 * `ENCODEX_JSDOC_CHANGED_LINES` environment variable. Without that variable
 * the rule stays quiet, so running this config over the whole tree only
 * validates JSDoc that the change actually touched.
 */

import tsParser from '@typescript-eslint/parser';
import tseslint from 'typescript-eslint';
import requireJsDoc from '../eslint-rules/require-jsdoc.mjs';
import noHardcodedStrings from '../eslint-rules/no-hardcoded-strings.mjs';

export default [
  {
    ignores: ['**/dist/**', '**/node_modules/**', '**/build/**', '**/coverage*/**'],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'e2e/**/*.{ts,tsx}', 'perf/**/*.{ts,tsx}', 'site/**/*.{ts,tsx}'],
    plugins: {
      // Registered so the `eslint-disable` directives that target
      // `@typescript-eslint` rules resolve instead of erroring with
      // "Definition for rule ... was not found".
      '@typescript-eslint': tseslint.plugin,
      encodex: {
        rules: {
          'require-jsdoc': requireJsDoc,
          // Registered (but off) so that the `eslint-disable-next-line`
          // directives in the source resolve instead of erroring with
          // "Definition for rule ... was not found".
          'no-hardcoded-strings': noHardcodedStrings,
        },
      },
    },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
    linterOptions: {
      // The rule is the only one enabled here, so a suppression directive that
      // targets it must not be reported as unused.
      reportUnusedDisableDirectives: 'off',
    },
    rules: {
      'encodex/require-jsdoc': 'error',
    },
  },
  {
    // Test files and test utilities document their behaviour through the
    // tests themselves.
    files: ['**/*.{test,spec}.{ts,tsx}', '**/__tests__/**/*.{ts,tsx}', '**/test-utils/**/*.{ts,tsx}', '**/test-setup*.ts'],
    rules: {
      'encodex/require-jsdoc': 'off',
    },
  },
];
