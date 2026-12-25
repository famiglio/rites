/**
 * @file Runs the validator of Renovate.
 */

import { spawnSync } from 'cross-spawn';

import { chooseLauncher } from './choose-launcher.js';
import { VALIDATOR_COMMAND } from './validator-command.js';
import { warnIfOutdated } from './warn-if-outdated.js';

const VALIDATOR_ARGS: readonly string[] = [
  // Fail too when the configuration needs a migration.
  '--strict',
  // The file is the configuration of a repository, not of a Renovate server.
  '--no-global',
];

/**
 * Runs the validator in the current folder, with its report shown in the
 * terminal.
 *
 * @param target - The arguments with the file to check.
 * @param env - The environment variables of the validator.
 * @returns The exit code, or 1 when a signal stopped the command.
 */
export function runValidator(
  target: readonly string[],
  env: NodeJS.ProcessEnv,
): number {
  const launcher = chooseLauncher();
  const { command } = launcher;
  if (command === VALIDATOR_COMMAND) warnIfOutdated();

  const result = spawnSync(
    command,
    [...launcher.args, ...VALIDATOR_ARGS, ...target],
    { env, stdio: ['ignore', 'inherit', 'inherit'] },
  );
  if (result.error) {
    throw new Error(`Could not run ${command}: ${result.error.message}`, {
      cause: result.error,
    });
  }
  return result.status ?? 1;
}
