import js from '@eslint/js';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules', 'playwright-report', 'test-results', '.auth'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: { '@typescript-eslint/no-floating-promises': 'error' },
  },
  {
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Skips here are deliberate and always carry a reason (e.g. feature not offered).
      'playwright/no-skipped-test': 'off',
      // Assertions shared by several specs live in src/utils/assertions.ts.
      'playwright/expect-expect': [
        'warn',
        { assertFunctionNames: ['expectRecordToMatch', 'expectCount'] },
      ],
    },
  },
);
