/**
 * @file Decides which command starts the validator.
 */

import { hasCommand } from '../../../../lib/external-command/has-command.js';
import { requireCommand } from '../../../../lib/external-command/require-command.js';
import { NPX_ARGS } from './npx-args.js';
import { PNPM_ARGS } from './pnpm-args.js';
import { VALIDATOR_COMMAND } from './validator-command.js';

/**
 * Chooses how to start the validator: the one in PATH, or a downloaded one
 * through `pnpm`, or through `npx` when pnpm is not installed.
 *
 * @returns The command, and its arguments before the ones of the validator.
 */
export function chooseLauncher(): { args: readonly string[]; command: string } {
  // The installed validator is the fastest one.
  if (hasCommand(VALIDATOR_COMMAND)) {
    return { args: [], command: VALIDATOR_COMMAND };
  }

  // Without it, download one. pnpm comes first, because our projects use it.
  if (hasCommand('pnpm')) return { args: PNPM_ARGS, command: 'pnpm' };
  requireCommand('npx', {
    reason: `The rite needs it to download Renovate, because "${VALIDATOR_COMMAND}" and "pnpm" are not installed either. Install pnpm, npm, which has npx, or the package "renovate", which has the validator.`,
    url: 'https://nodejs.org/en/download',
  });
  return { args: NPX_ARGS, command: 'npx' };
}
