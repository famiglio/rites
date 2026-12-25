/**
 * @file Finds the Renovate configuration to check.
 */

import { existsSync } from 'node:fs';

import { resolveConfigFile } from '../../../../lib/resolve-config-file.js';
import { hasPackageConfig } from './has-package-config.js';
import { RENOVATE_FILES } from './renovate-files.js';

/**
 * Finds what the validator has to check.
 *
 * @param positionals - The positional arguments from the command line.
 * @returns The arguments with the file: none when the configuration is in
 * `package.json`, and `undefined` when there is no configuration.
 */
export function findTarget(
  positionals: readonly string[],
): string[] | undefined {
  // Without an argument, use the first file that Renovate would use.
  const found = RENOVATE_FILES.find((file) => existsSync(file));
  if (found === undefined && positionals.length === 0) {
    return hasPackageConfig() ? [] : undefined;
  }

  // Check that the file exists, inside the project.
  const file = resolveConfigFile(positionals, found ?? '');
  if (file !== 'package.json') return [file];
  // With its path, the validator would read all of package.json as the
  // configuration. It reads only the right fields without a path.
  if (hasPackageConfig()) return [];
  throw new Error(
    'package.json has no "renovate" or "renovate-config" field to check.',
  );
}
