/**
 * @file Updates pnpm with its own command.
 */

import { execFileSync } from 'node:child_process';

import { commandCall } from '../../../../lib/external-command/command-call.js';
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
  const { args, file, shell } = commandCall('pnpm', ['self-update', version]);
  execFileSync(file, args, {
    shell,
    stdio: ['inherit', isJson ? process.stderr.fd : 'inherit', 'inherit'],
  });

  // pnpm does not add the field when it is missing.
  if (readPnpmVersion() === undefined) {
    writePnpmVersion(version);
  }
}
