/**
 * @file Runs the check of Lefthook.
 */

import { spawnSync } from 'node:child_process';

import { commandCall } from '../../../../lib/external-command/command-call.js';
import { LEFTHOOK_COMMAND } from './lefthook-command.js';
import type { ValidatorResult } from './validator-result.js';

/**
 * Runs `lefthook validate` in the current folder.
 *
 * @returns What the command reported.
 */
export function runLefthookValidate(): ValidatorResult {
  const { args, file, shell } = commandCall(LEFTHOOK_COMMAND, ['validate']);
  const { error, status, stderr, stdout } = spawnSync(file, args, {
    encoding: 'utf8',
    shell,
  });
  if (error) {
    throw new Error(`Could not run ${LEFTHOOK_COMMAND}: ${error.message}`, {
      cause: error,
    });
  }
  return { status, stderr, stdout };
}
