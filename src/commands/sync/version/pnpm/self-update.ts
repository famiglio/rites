/**
 * @file Updates pnpm with its own command.
 */

import { runChecked } from '../../../../lib/external-command/run-checked.js';
import { readPnpmVersion } from './read-pnpm-version.js';
import { writePnpmVersion } from './write-pnpm-version.js';

/**
 * Updates pnpm in the current folder and on the computer.
 *
 * @param version - The exact version to move to.
 * @param isJson - Whether the standard output is only for JSON. The output of
 * pnpm then goes to the standard error.
 */
export function selfUpdate(version: string, isJson: boolean): void {
  runChecked('pnpm', ['self-update', version], {
    stdio: ['inherit', isJson ? process.stderr.fd : 'inherit', 'inherit'],
  });

  // pnpm does not add the field when it is missing.
  if (readPnpmVersion() === undefined) {
    writePnpmVersion(version);
  }
}
