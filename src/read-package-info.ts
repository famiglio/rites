/**
 * @file Reads what the command prints about itself from `package.json`.
 */

import { readFileSync } from 'node:fs';

/**
 * The fields of `package.json` that the command prints.
 */
export interface PackageInfo {
  name: string;
  version: string;
  description: string;
}

/**
 * Reads the name, version and description from `package.json`, which sits
 * one folder above both `src/` and `dist/`.
 *
 * @returns The package information.
 */
export function readPackageInfo(): PackageInfo {
  const url = new URL('../package.json', import.meta.url);

  return JSON.parse(readFileSync(url, 'utf8')) as PackageInfo;
}
