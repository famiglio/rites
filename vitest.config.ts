/**
 * @file Vitest configuration of the command-line tool.
 * @see {@link https://vitest.dev/config/ | Vitest config documentation}
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      // Count every source file, also the ones that no test imports.
      include: ['src/**/*.ts'],
      reporter: ['text'],
    },
  },
});
