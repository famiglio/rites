/**
 * @file Reads the version of pnpm that the project declares.
 */

import { readPackageJson } from '../../../../lib/read-package-json.js';

/**
 * Reads the version of pnpm that the project in the current folder declares.
 *
 * @returns The version in `packageManager`, without its hash, or `undefined`
 * when `packageManager` is missing.
 */
export function readPnpmVersion(): string | undefined {
  const manifest = readPackageJson();
  const packageManager = manifest['packageManager'];
  if (packageManager === undefined) return undefined;
  const version =
    typeof packageManager === 'string'
      ? /^pnpm@([^+]+)/.exec(packageManager)?.[1]
      : undefined;
  if (version === undefined) {
    throw new Error(
      `packageManager in package.json must be pnpm with an exact version, such as pnpm@12.29.0. Found ${String(packageManager)}.`,
    );
  }
  return version;
}
