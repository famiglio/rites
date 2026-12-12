/**
 * @file ESLint flat configuration for this project.
 * @see {@link https://eslint.org/docs/latest/use/configure/ | ESLint documentation}
 */

import { defineConfig, globalIgnores } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

/**
 * @type {import('eslint').Linter.Config[]}
 */
export default defineConfig([
  globalIgnores([
    // Ignore Famiglio's Rede standards except *.local.md files
    'docs/standards/**/!(*.local).md',
  ]),

  famiglio.configs.recommended,
]);
