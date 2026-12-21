/**
 * @file The `rites validate config lefthook` command: checks the Lefthook
 * configuration of the current folder with `lefthook validate`, and shows its
 * report. Checks first that `lefthook` is installed, and that the folder is
 * in a Git repository. Only checks: the problems need a person, so there is no `--fix`.
 */

import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

import { commandCall } from '../lib/command-call.js';
import { requireCommand } from '../lib/require-command.js';
import { print, printError, printSuccess } from '../output.js';

const LEFTHOOK_COMMAND = 'lefthook';
const LEFTHOOK_URL = 'https://lefthook.dev/installation/';

/**
 * The help text of the `validate config lefthook` command.
 */
export const VALIDATE_CONFIG_LEFTHOOK_HELP: string = [
  'Usage: rites validate config lefthook [options]',
  '',
  'Checks the Lefthook configuration with "lefthook validate".',
  'Exits with 1 when the configuration is not valid.',
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate config lefthook',
].join('\n');

/**
 * What `lefthook validate` reported.
 */
export interface ValidatorResult {
  /**
   * The exit code, or `null` when a signal stopped the command.
   */
  readonly status: number | null;
  /**
   * What the command wrote on the standard error.
   */
  readonly stderr: string;
  /**
   * What the command wrote on the standard output.
   */
  readonly stdout: string;
}

/**
 * Stops the command outside a Git repository: there, `lefthook validate`
 * prints an error, but exits with 0.
 */
export function requireGitRepository(): void {
  const { args, file, shell } = commandCall('git', ['rev-parse', '--git-dir']);
  const { error, status, stderr } = spawnSync(file, args, {
    encoding: 'utf8',
    shell,
  });
  if (error) {
    throw new Error(`Could not run git: ${error.message}`, { cause: error });
  }
  if (status !== 0) {
    throw new Error(
      `Lefthook can check its configuration only in a Git repository. Run this command inside one.\n${stderr.trim()}`,
    );
  }
}

/**
 * Runs `lefthook validate` in the current folder.
 *
 * @returns What the command reported.
 */
export function runLefthookValidate(): ValidatorResult {
  const { args, file, shell } = commandCall(LEFTHOOK_COMMAND, ['validate']);
  const { error, status, stderr, stdout } = spawnSync(file, args, {
    encoding: 'utf8',
    shell,
  });
  if (error) {
    throw new Error(`Could not run ${LEFTHOOK_COMMAND}: ${error.message}`, {
      cause: error,
    });
  }
  return { status, stderr, stdout };
}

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
  printError('Fix the errors above, then run this command again.');

  return status ?? 1;
}

/**
 * Runs the `validate config lefthook` command with its arguments.
 *
 * @param args - The arguments after `rites validate config lefthook`.
 * @returns The exit code.
 */
export function runValidateConfigLefthook(args: readonly string[]): number {
  if (!args.includes('--help') && !args.includes('-h')) {
    requireCommand(LEFTHOOK_COMMAND, {
      reason: 'The rite needs it to validate the Lefthook configuration.',
      url: LEFTHOOK_URL,
    });
    requireCommand('git', {
      reason: 'Lefthook needs it to find the repository.',
      url: 'https://git-scm.com/downloads',
    });
    requireGitRepository();
  }

  return run({ args, validate: runLefthookValidate });
}
