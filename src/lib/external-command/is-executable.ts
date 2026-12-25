/**
 * @file Says whether a file can run.
 */

import { accessSync, constants, statSync } from 'node:fs';

/**
 * Says whether a path is a file that can run.
 *
 * @param file - The path.
 * @returns Whether it can run.
 */
export function isExecutable(file: string): boolean {
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    // The file is missing, or this person cannot run it: try the next folder.
    return false;
  }
}
