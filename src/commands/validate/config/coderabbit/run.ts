/**
 * @file The steps of `rites validate config coderabbit`, with the validator as
 * an argument, so that the tests can use a fake one.
 */

import { parseArgs } from 'node:util';

import { print } from '../../../../output/print.js';
import { resolveConfigArgs } from './resolve-config-args.js';
import { VALIDATE_CONFIG_CODERABBIT_HELP } from './validate-config-coderabbit-help.js';

/**
 * Runs the CodeRabbit validator with arguments in the current folder and
 * returns its exit code.
 */
export type ValidatorRunner = (args: readonly string[]) => number;

/**
 * What a validation run uses.
 */
export interface RunOptions {
  /**
   * The arguments of the command line.
   */
  readonly args: readonly string[];
  /**
   * Runs `coderabbit` with arguments. Tests use a fake one.
   */
  readonly runValidator: ValidatorRunner;
}

/**
 * Validates the CodeRabbit configuration file and returns the exit code.
 *
 * @param options - The command-line arguments and validator runner.
 * @returns The exit code of the validator.
 */
export function run(options: RunOptions): number {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args: [...options.args],
    options: {
      help: { default: false, short: 'h', type: 'boolean' },
    },
  });
  if (values.help) {
    print(VALIDATE_CONFIG_CODERABBIT_HELP);

    return 0;
  }

  const validatorArgs = resolveConfigArgs(positionals);

  return options.runValidator(validatorArgs);
}
