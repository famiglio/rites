/**
 * @file Validates `.coderabbit.yaml` in the current folder (or a given
 * configuration file inside it) with the CodeRabbit CLI (`coderabbit config
 * validate`), and shows its report. Checks first that `coderabbit` is
 * installed. Only checks: the problems need a person, so there is no `--fix`.
 */

import { spawnSync } from 'node:child_process';
import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { type CommandCall, commandCall } from './lib/command-call.ts';
import { requireCommand } from './lib/require-command.ts';
import { resolveInsideCwd } from './lib/safe-path.ts';

/**
 * The default CodeRabbit configuration file expected in the current folder.
 */
export const CODERABBIT_FILE = '.coderabbit.yaml';

const CODERABBIT_COMMAND = 'coderabbit';
const CODERABBIT_URL = 'https://docs.coderabbit.ai/cli';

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
 * @param platform - The system that runs the script.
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
 * @param platform - The system that runs the script.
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
 * @param args - The arguments for `coderabbit`.
 * @returns The exit code of `coderabbit`, or 1 when a signal stopped it.
 */
export function runCoderabbit(args: readonly string[]): number {
  const { args: callArgs, file, shell } = prepareCoderabbitCall(args);
  const result = spawnSync(file, callArgs, {
    shell,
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
 * Validates the CodeRabbit configuration file and returns the exit code.
 *
 * @param options - The command-line arguments and validator runner.
 * @returns The exit code of the validator.
 */
export function run(options: RunOptions): number {
  const { positionals } = parseArgs({
    allowPositionals: true,
    args: [...options.args],
    options: {},
  });
  const validatorArgs = resolveConfigArgs(positionals);
  return options.runValidator(validatorArgs);
}

/**
 * Runs the script from the command line.
 */
function main(): void {
  requireCommand(CODERABBIT_COMMAND, {
    reason: `The script needs it to validate ${CODERABBIT_FILE}.`,
    url: CODERABBIT_URL,
  });
  const exitCode = run({
    args: process.argv.slice(2),
    runValidator: runCoderabbit,
  });
  if (exitCode === 0) {
    return;
  }

  console.error(
    '\nThe CodeRabbit configuration is not valid. Fix the errors above, then run this script again.',
  );
  process.exitCode = exitCode;
}

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
