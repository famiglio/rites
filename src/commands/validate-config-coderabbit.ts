/**
 * @file The `rites validate config coderabbit` command: validates
 * `.coderabbit.yaml` in the current folder (or a given configuration file
 * inside it) with the CodeRabbit CLI (`coderabbit config validate`), and shows
 * its report. Checks first that `coderabbit` is installed. Only checks: the
 * problems need a person, so there is no `--fix`.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { type CommandCall, commandCall } from '../lib/command-call.js';
import { requireCommand } from '../lib/require-command.js';
import { resolveInsideCwd } from '../lib/safe-path.js';
import { print, printError } from '../output.js';

/**
 * The default CodeRabbit configuration file expected in the current folder.
 */
export const CODERABBIT_FILE = '.coderabbit.yaml';

const CODERABBIT_COMMAND = 'coderabbit';
const CODERABBIT_URL = 'https://docs.coderabbit.ai/cli';

/**
 * The help text of the `validate config coderabbit` command.
 */
export const VALIDATE_CONFIG_CODERABBIT_HELP: string = [
  'Usage: rites validate config coderabbit [config file] [options]',
  '',
  `Validates ${CODERABBIT_FILE} in the current folder, or a given configuration file inside it, with the CodeRabbit CLI.`,
  `It needs the "${CODERABBIT_COMMAND}" command: ${CODERABBIT_URL}`,
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate config coderabbit',
  '  rites validate config coderabbit .coderabbit.yaml',
  '  rites validate config coderabbit config/coderabbit.yml',
].join('\n');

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
 * Says whether an error means that a file does not exist.
 *
 * @param error - Any thrown value.
 * @returns Whether its code is `ENOENT`.
 */
function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ENOENT'
  );
}

/**
 * Checks the optional configuration file argument inside the current folder
 * and builds the arguments for `coderabbit`.
 *
 * @param positionals - The positional arguments from the command line.
 * @param platform - The system that runs the command.
 * @returns The arguments to pass to `coderabbit`.
 */
export function resolveConfigArgs(
  positionals: readonly string[],
  platform: NodeJS.Platform = process.platform,
): string[] {
  if (positionals.length > 1) {
    throw new Error('Pass at most one configuration file to validate.');
  }
  const [targetName = CODERABBIT_FILE] = positionals;

  let resolved: string;
  try {
    resolved = resolveInsideCwd(targetName);
  } catch (error) {
    // Missing file: report a clear message instead of a raw ENOENT error.
    if (isNotFound(error)) {
      throw new Error(`"${targetName}" is not a file that exists.`, {
        cause: error,
      });
    }
    throw error;
  }

  if (!statSync(resolved).isFile()) {
    throw new Error(`"${targetName}" is not a file that exists.`);
  }

  // Always pass the path: without one, the CLI validates the file in the root
  // of the repository, which is not the checked file in a nested folder.
  const rawRelative = path.relative(realpathSync(process.cwd()), resolved);
  const relativePath =
    platform === 'win32' ? rawRelative.replaceAll('\\', '/') : rawRelative;
  return ['config', 'validate', relativePath];
}

/**
 * Prepares the `coderabbit` invocation. Uses direct argument execution on
 * POSIX so validated filesystem paths with spaces, Unicode, or literal
 * backslashes work safely without a shell; keeps `commandCall` shell guards
 * on Windows.
 *
 * @param args - The arguments for `coderabbit`.
 * @param platform - The system that runs the command.
 * @returns The command invocation for `spawnSync`.
 */
export function prepareCoderabbitCall(
  args: readonly string[],
  platform: NodeJS.Platform = process.platform,
): CommandCall {
  return platform === 'win32'
    ? commandCall(CODERABBIT_COMMAND, args, platform)
    : { args: [...args], file: CODERABBIT_COMMAND, shell: false };
}

/**
 * Runs `coderabbit` in the current folder, with its report shown in the
 * terminal.
 *
 * The command is fixed: only the configuration path, checked inside the
 * current folder, changes. A shell starts the command only on Windows, where
 * npm installs it as a `.cmd` file, and `commandCall` refuses every argument
 * that a shell would read as code.
 *
 * @param args - The arguments for `coderabbit`.
 * @returns The exit code of `coderabbit`, or 1 when a signal stopped it.
 */
export function runCoderabbit(args: readonly string[]): number {
  const result =
    process.platform === 'win32'
      ? spawnCoderabbitOnWindows(args)
      : spawnSync(CODERABBIT_COMMAND, [...args], {
          stdio: ['ignore', 'inherit', 'inherit'],
        });
  if (result.error) {
    throw new Error(
      `Could not run ${CODERABBIT_COMMAND}: ${result.error.message}`,
      { cause: result.error },
    );
  }
  return result.status ?? 1;
}

/**
 * Starts `coderabbit` through the shell on Windows, where it is a `.cmd` file
 * that only a shell can run.
 *
 * @param args - The arguments for `coderabbit`.
 * @returns The spawn result.
 */
function spawnCoderabbitOnWindows(
  args: readonly string[],
): SpawnSyncReturns<Buffer> {
  const { args: callArgs, file } = prepareCoderabbitCall(args, 'win32');
  // commandCall refuses any argument with a character that a shell reads.
  return spawnSync(file, callArgs, {
    shell: true,
    stdio: ['ignore', 'inherit', 'inherit'],
  });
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

/**
 * Runs the `validate config coderabbit` command with its arguments.
 *
 * @param args - The arguments after `rites validate config coderabbit`.
 * @returns The exit code.
 */
export function runValidateConfigCoderabbit(args: readonly string[]): number {
  if (!args.includes('--help') && !args.includes('-h')) {
    requireCommand(CODERABBIT_COMMAND, {
      reason: `The rite needs it to validate ${CODERABBIT_FILE}.`,
      url: CODERABBIT_URL,
    });
  }

  const exitCode = run({ args, runValidator: runCoderabbit });
  if (exitCode !== 0) {
    printError(
      'The CodeRabbit configuration is not valid. Fix the errors above, then run this command again.',
    );
  }

  return exitCode;
}
