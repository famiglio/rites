/**
 * @file The `rites validate config` command: checks the configuration files
 * of the project with the tool that owns each one.
 */

import { print, printError } from '../output.js';
import { runValidateConfigLefthook } from './validate-config-lefthook.js';

/**
 * The help text of the `validate config` command.
 */
export const VALIDATE_CONFIG_HELP: string = [
  'Usage: rites validate config <command> [options]',
  '',
  'Checks the configuration files of the project with their tools.',
  '',
  'Commands:',
  '  lefthook            Check the Lefthook configuration',
  '',
  'Run "rites validate config <command> --help" for the options of a command.',
].join('\n');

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

  if (command === 'lefthook') {
    return runValidateConfigLefthook(rest);
  }

  printError(
    `rites validate config: unknown command "${command}". Run "rites validate config --help".`,
  );

  return 1;
}
