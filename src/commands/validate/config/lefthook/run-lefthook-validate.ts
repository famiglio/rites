/**
 * @file Runs the check of Lefthook.
 */

import { spawnSync } from 'cross-spawn';

import { LEFTHOOK_COMMAND } from './lefthook-command.js';
import type { ValidatorResult } from './validator-result.js';

/**
 * Runs `lefthook validate` in the current folder.
 *
 * @returns What the command reported.
 */
export function runLefthookValidate(): ValidatorResult {
  const { error, status, stderr, stdout } = spawnSync(
    LEFTHOOK_COMMAND,
    ['validate'],
    { encoding: 'utf8' },
  );
  if (error) {
    throw new Error(`Could not run ${LEFTHOOK_COMMAND}: ${error.message}`, {
      cause: error,
    });
  }
  return { status, stderr, stdout };
}
