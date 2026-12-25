/**
 * @file The `rites validate config renovate` command: validates the Renovate
 * configuration of the current folder, or a given file inside it, with
 * `renovate-config-validator`, and shows its report. Finds the configuration
 * in the places that Renovate documents. Uses the validator in PATH, and warns
 * when it is outdated. Without one, downloads it with `pnpm dlx`, or with `npx`
 * when pnpm is not installed. Reads the `RENOVATE_CONFIG_FILE` environment
 * variable. Only checks: the problems need a person, so there is no `--fix`.
 */

import { parseArgs } from 'node:util';

import { print } from '../../../../output/print.js';
import { printError } from '../../../../output/print-error.js';
import { printWarning } from '../../../../output/print-warning.js';
import { findTarget } from './find-target.js';
import { runValidator } from './run-validator.js';
import { VALIDATE_CONFIG_RENOVATE_HELP } from './validate-config-renovate-help.js';
import { validatePackageConfig } from './validate-package-config.js';

/**
 * Runs the `validate config renovate` command with its arguments.
 *
 * @param args - The arguments after `rites validate config renovate`.
 * @returns The exit code: 0 too when there is no configuration to check.
 */
export function runValidateConfigRenovate(args: readonly string[]): number {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args: [...args],
    options: {
      help: { default: false, short: 'h', type: 'boolean' },
    },
  });
  if (values.help) {
    print(VALIDATE_CONFIG_RENOVATE_HELP);

    return 0;
  }

  // 1. Find the configuration. A project without one has nothing to check.
  const target = findTarget(positionals);
  if (target === undefined) {
    printWarning(
      'No Renovate configuration found, so there is nothing to check. If you have one, pass its path.',
    );

    return 0;
  }

  // 2. Check it. In package.json, the validator needs other settings.
  const exitCode =
    target.length === 0
      ? validatePackageConfig()
      : runValidator(target, process.env);
  if (exitCode !== 0) {
    // pnpm and npx also fail when they cannot download Renovate.
    printError(
      'The Renovate configuration is not valid, or the check could not run. Fix the errors above, then run this command again.',
    );
  }

  return exitCode;
}
