/**
 * @file The `rites validate` command: checks the configuration files and the
 * agent skills of the project.
 */

import { print, printError } from '../output.js';
import { runValidateConfig, runValidateConfigs } from './validate-config.js';
import { runValidateSkills } from './validate-skills.js';

/**
 * The help text of the `validate` command.
 */
export const VALIDATE_HELP: string = [
  'Usage: rites validate <command> [options]',
  '',
  'Checks the configuration files and the agent skills of the project.',
  '',
  'Commands:',
  '  config              Check the configuration files of a tool',
  '  configs             Check every configuration file at once, in parallel',
  '  skills              Check the agent skills',
  '',
  'Run "rites validate <command> --help" for the options of a command.',
].join('\n');

/**
 * Runs the `validate` command with its arguments.
 *
 * @param args - The arguments after `rites validate`.
 * @returns The exit code.
 */
export async function runValidate(args: readonly string[]): Promise<number> {
  const [command, ...rest] = args;

  if (command === undefined || ['--help', '-h'].includes(command)) {
    print(VALIDATE_HELP);

    return 0;
  }

  if (command === 'config') {
    return runValidateConfig(rest);
  }

  if (command === 'configs') {
    return runValidateConfigs(rest);
  }

  if (command === 'skills') {
    return runValidateSkills(rest);
  }

  printError(
    `rites validate: unknown command "${command}". Run "rites validate --help".`,
  );

  return 1;
}
