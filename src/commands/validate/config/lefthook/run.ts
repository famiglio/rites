/**
 * @file The steps of `rites validate config lefthook`, with the validator as an
 * argument, so that the tests can use a fake one.
 */

import { parseArgs } from 'node:util';

import { print } from '../../../../output/print.js';
import { printError } from '../../../../output/print-error.js';
import { printHint } from '../../../../output/print-hint.js';
import { printSuccess } from '../../../../output/print-success.js';
import { VALIDATE_CONFIG_LEFTHOOK_HELP } from './validate-config-lefthook-help.js';
import type { ValidatorResult } from './validator-result.js';

/**
 * Where a run works, and what it uses.
 */
export interface RunOptions {
  /**
   * The arguments of the command line.
   */
  readonly args: readonly string[];
  /**
   * Checks the configuration. Tests use a fake one.
   */
  readonly validate: () => ValidatorResult;
}

/**
 * Checks the Lefthook configuration, and prints the result.
 *
 * @param options - What the run uses.
 * @returns The exit code: 1 when the configuration is not valid.
 */
export function run(options: RunOptions): number {
  const { values } = parseArgs({
    args: [...options.args],
    options: {
      help: { default: false, short: 'h', type: 'boolean' },
    },
  });

  if (values.help) {
    print(VALIDATE_CONFIG_LEFTHOOK_HELP);

    return 0;
  }

  // Lefthook writes its report on both outputs.
  const { status, stderr, stdout } = options.validate();
  const report = `${stdout}${stderr}`.trim();

  if (status === 0) {
    printSuccess(
      report === '' ? 'The Lefthook configuration is valid.' : report,
    );

    return 0;
  }

  printError(
    report === '' ? 'The Lefthook configuration is not valid.' : report,
  );
  printHint('Fix the errors above, then run this command again.');

  return status ?? 1;
}
