/**
 * @file Finds the folder of an installed package.
 */

import { realpath } from 'node:fs/promises';
import { findPackageJSON } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Finds the folder of an installed package, the way Node.js finds an import
 * from the given folder, but without the package's `exports`.
 *
 * @param name - The scoped or unscoped name, such as `@famiglio/ide-config`.
 * @param cwd - The folder the lookup starts from.
 * @returns The real path of the package folder.
 * @throws {Error} When the package is not installed.
 */
export async function findPackageFolder(
  name: string,
  cwd: string,
): Promise<string> {
  let packageJson: string | undefined;

  try {
    packageJson = findPackageJSON(
      name,
      pathToFileURL(path.join(cwd, 'index.js')),
    );
  } catch (error: unknown) {
    // A missing package is reported below; every other error is real.
    if (
      !(error instanceof Error) ||
      !('code' in error) ||
      error.code !== 'ERR_MODULE_NOT_FOUND'
    ) {
      throw new Error(`Could not find the package ${name}`, { cause: error });
    }
  }

  if (packageJson === undefined) {
    throw new Error(`Package is not installed: ${name}`);
  }

  // pnpm links packages; the real path keeps a folder from being copied as a
  // link.
  return realpath(path.dirname(packageJson));
}
