/**
 * @file The `rites validate config` command: checks the configuration files
 * of the project with the tool that owns each one.
 */

import { parseArgs } from 'node:util';

import { print, printError, printSuccess } from '../output.js';
import { runValidateConfigCoderabbit } from './validate-config-coderabbit.js';
import { runValidateConfigLefthook } from './validate-config-lefthook.js';
import { runValidateConfigRenovate } from './validate-config-renovate.js';

/**
 * Runs one configuration check with its arguments.
 */
export type ConfigCommand = (
  args: readonly string[],
) => number | Promise<number>;

/**
 * The configuration checks, by the name of the tool.
 */
export const CONFIG_COMMANDS: ReadonlyMap<string, ConfigCommand> = new Map([
  ['coderabbit', runValidateConfigCoderabbit],
  ['lefthook', runValidateConfigLefthook],
  ['renovate', runValidateConfigRenovate],
]);

/**
 * The help text of the `validate config` command.
 */
export const VALIDATE_CONFIG_HELP: string = [
  'Usage: rites validate config <command> [options]',
  '',
  'Checks the configuration files of the project with their tools.',
  '',
  'Commands:',
  '  coderabbit          Check the CodeRabbit configuration',
  '  lefthook            Check the Lefthook configuration',
  '  renovate            Check the Renovate configuration',
  '',
  'Run "rites validate config <command> --help" for the options of a command.',
].join('\n');

/**
 * The help text of the `validate configs` command.
 */
export const VALIDATE_CONFIGS_HELP: string = [
  'Usage: rites validate configs [options]',
  '',
  'Runs every "rites validate config <command>" in parallel.',
  'Exits with 1 when any of them fails.',
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate configs',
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

  const check = CONFIG_COMMANDS.get(command);
  if (check !== undefined) {
    return check(rest);
  }

  printError(
    `rites validate config: unknown command "${command}". Run "rites validate config --help".`,
  );

  return 1;
}

/**
 * Runs every configuration check at once.
 *
 * @param args - The arguments after `rites validate configs`.
 * @param commands - The checks to run, by name. Tests use their own.
 * @returns The exit code: 1 when any check failed.
 */
export async function runValidateConfigs(
  args: readonly string[],
  commands: ReadonlyMap<string, ConfigCommand> = CONFIG_COMMANDS,
): Promise<number> {
  const { values } = parseArgs({
    args: [...args],
    options: {
      help: { default: false, short: 'h', type: 'boolean' },
    },
  });

  if (values.help) {
    print(VALIDATE_CONFIGS_HELP);

    return 0;
  }

  const results = await Promise.all(
    [...commands].map(async ([name, check]) => {
      try {
        return { code: await check([]), name };
      } catch (error) {
        printError(
          `${name}: ${error instanceof Error ? error.message : String(error)}`,
        );

        return { code: 1, name };
      }
    }),
  );

  const failed = results.filter(({ code }) => code !== 0);
  if (failed.length === 0) {
    printSuccess(`All ${results.length} configuration checks passed.`);

    return 0;
  }

  printError(
    `${failed.length} of ${results.length} configuration checks failed: ${failed.map(({ name }) => name).join(', ')}.`,
  );

  return 1;
}
