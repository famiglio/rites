/**
 * @file The `rites validate configs` command: runs every configuration check at
 * once.
 */

import { parseArgs } from 'node:util';

import { print } from '../../../output/print.js';
import { printError } from '../../../output/print-error.js';
import { printSuccess } from '../../../output/print-success.js';
import {
  CONFIG_COMMANDS,
  type ConfigCommand,
} from '../config/config-commands.js';
import { VALIDATE_CONFIGS_HELP } from './validate-configs-help.js';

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

  // Run all the checks together. An error in one does not stop the others.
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

  // Say how many failed, and which ones.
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
