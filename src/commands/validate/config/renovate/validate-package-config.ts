/**
 * @file Checks a Renovate configuration that is in `package.json`. Reads the
 * `RENOVATE_CONFIG_FILE` environment variable.
 */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { runValidator } from './run-validator.js';

/**
 * Checks the configuration in `package.json`. Without a path, the validator
 * also checks any `config.js` of the folder, as the settings of a Renovate
 * server, so this gives it empty settings instead. Keeps the ones that the
 * person chose with `RENOVATE_CONFIG_FILE`.
 *
 * @returns The exit code of the validator.
 */
export function validatePackageConfig(): number {
  if (process.env['RENOVATE_CONFIG_FILE'] !== undefined) {
    return runValidator([], process.env);
  }

  // Make empty settings in a temporary folder, and delete it at the end.
  const folder = mkdtempSync(path.join(tmpdir(), 'rites-renovate-'));
  try {
    const settings = path.join(folder, 'config.json');
    writeFileSync(settings, '{}');
    return runValidator([], {
      ...process.env,
      RENOVATE_CONFIG_FILE: settings,
    });
  } finally {
    rmSync(folder, { force: true, recursive: true });
  }
}
