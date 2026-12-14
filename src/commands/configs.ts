/**
 * @file The `rites configs` command: `rites configs <name> --validate` checks
 * a configuration file in the current folder with its own validator, shows
 * its report, and exits with its exit code: `.coderabbit.yaml` with the
 * CodeRabbit CLI, and the Renovate configuration with
 * `renovate-config-validator`, through `pnpm dlx`. Stops first when the
 * program it needs is not installed. Runs `coderabbit` or `pnpm`.
 */

import process from 'node:process';
import { parseArgs } from 'node:util';

import { print, printError } from '../output.js';
import type { Program } from '../run-program.js';
import { assertInstalled, runProgramInTerminal } from '../run-program.js';

/**
 * How to validate one configuration.
 */
interface Validator {
  /**
  The program that runs the validator.
  */
  program: Program;
  /**
  Its arguments.
  */
  args: readonly string[];
}

/**
 * The validators, by configuration name.
 */
const VALIDATORS: ReadonlyMap<string, Validator> = new Map([
  ['coderabbit', { program: 'coderabbit', args: ['config', 'validate'] }],
  [
    'renovate',
    {
      program: 'pnpm',
      args: [
        'dlx',
        // The packages of renovate whose install scripts may run (DP-3).
        '--allow-build=core-js-pure,dtrace-provider,protobufjs,re2',
        '--package',
        'renovate',
        'renovate-config-validator',
        '--strict',
      ],
    },
  ],
]);

/**
 * The help text of the `configs` command.
 */
export const CONFIGS_HELP: string = [
  'Usage: rites configs <coderabbit | renovate> --validate',
  '',
  'Checks a configuration file in the current folder with its own validator,',
  'and exits with 1 when it is invalid or missing:',
  '',
  '  coderabbit  .coderabbit.yaml, with the CodeRabbit CLI (coderabbit)',
  '  renovate    The Renovate configuration, with renovate-config-validator',
  '              --strict, through pnpm dlx',
  '',
  'Stops when the program it needs is not installed.',
  '',
  'Options:',
  '  --validate  Check the configuration file',
  '  -h, --help  Show this help',
].join('\n');

/**
 * Runs the `configs` command with its arguments.
 *
 * @param args - The arguments after `configs`.
 * @returns The exit code: the one of the validator, or 1 for a usage error.
 */
export async function runConfigs(args: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: {
      validate: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    print(CONFIGS_HELP);

    return 0;
  }

  const [name, ...extra] = positionals;
  const validator = name === undefined ? undefined : VALIDATORS.get(name);

  if (validator === undefined || extra.length > 0) {
    printError(
      `rites configs: ${name === undefined ? 'name the configuration' : `unknown configuration "${positionals.join(' ')}"`}.\n\n${CONFIGS_HELP}`,
    );

    return 1;
  }

  if (values.validate !== true) {
    printError(
      `rites configs ${name}: name what to do, such as --validate.\n\n${CONFIGS_HELP}`,
    );

    return 1;
  }

  assertInstalled(`configs ${name}`, [validator.program]);

  // The validator prints its own report, in its own colors.
  return runProgramInTerminal(validator.program, validator.args, process.cwd());
}
