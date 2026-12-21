/**
 * @file Finds the configuration file that a `rites validate config` command
 * checks: the one of the command line, or the default one of the tool. Refuses
 * files that do not exist, and files outside the current folder.
 */

import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';

import { resolveInsideCwd } from './safe-path.js';

/**
 * Says whether an error means that a file does not exist.
 *
 * @param error - Any thrown value.
 * @returns Whether its code is `ENOENT`.
 */
function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ENOENT'
  );
}

/**
 * Finds the configuration file to check, inside the current folder.
 *
 * @param positionals - The positional arguments from the command line.
 * @param defaultFile - The file to check when there is no argument.
 * @param platform - The system that runs the command.
 * @returns The path of the file, relative to the current folder, with `/`
 * between its parts.
 */
export function resolveConfigFile(
  positionals: readonly string[],
  defaultFile: string,
  platform: NodeJS.Platform = process.platform,
): string {
  if (positionals.length > 1) {
    throw new Error('Pass at most one configuration file to validate.');
  }
  const [targetName = defaultFile] = positionals;

  let resolved: string;
  try {
    resolved = resolveInsideCwd(targetName);
  } catch (error) {
    // Missing file: report a clear message instead of a raw ENOENT error.
    if (isNotFound(error)) {
      throw new Error(`"${targetName}" is not a file that exists.`, {
        cause: error,
      });
    }
    throw error;
  }

  if (!statSync(resolved).isFile()) {
    throw new Error(`"${targetName}" is not a file that exists.`);
  }

  const relative = path.relative(realpathSync(process.cwd()), resolved);
  return platform === 'win32' ? relative.replaceAll('\\', '/') : relative;
}
