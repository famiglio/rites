/**
 * @file The `rites validate config` command: checks the configuration files of
 * the project with the tool that owns each one.
 */

import { print } from '../../../output/print.js';
import { printError } from '../../../output/print-error.js';
import { CONFIG_COMMANDS } from './config-commands.js';
import { VALIDATE_CONFIG_HELP } from './validate-config-help.js';

/**
 * Runs the `validate config` command with its arguments.
 *
 * @param args - The arguments after `rites validate config`.
 * @returns The exit code.
 */
export async function runValidateConfig(
  args: readonly string[],
): Promise<number> {
  const [command, ...rest] = args;

  if (command === undefined || ['--help', '-h'].includes(command)) {
    print(VALIDATE_CONFIG_HELP);

    return 0;
  }

  const check = CONFIG_COMMANDS.get(command);
  if (check !== undefined) {
    return check(rest);
  }

  printError(
    `rites validate config: unknown command "${command}". Run "rites validate config --help".`,
  );

  return 1;
}
