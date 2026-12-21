/**
 * @file The `rites validate config renovate` command: validates the Renovate
 * configuration of the current folder, or a given file inside it, with
 * `renovate-config-validator`, and shows its report. Finds the configuration
 * in the places that Renovate documents. Uses the validator in PATH, and warns
 * when it is outdated. Without one, downloads it with `pnpm dlx`, or with `npx`
 * when pnpm is not installed. Reads the `RENOVATE_CONFIG_FILE` environment
 * variable. Only checks: the problems need a person, so there is no `--fix`.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { commandCall } from '../lib/command-call.js';
import { resolveConfigFile } from '../lib/config-file.js';
import { hasCommand, requireCommand } from '../lib/require-command.js';
import { readInsideCwd } from '../lib/safe-path.js';
import { print, printError, printWarning } from '../output.js';

/**
 * The files that can hold the configuration, in the order of Renovate, which
 * uses only the first one. After them, it reads `package.json`.
 *
 * @see https://docs.renovatebot.com/configuration-options/#locations-for-configuration-filenames
 */
export const RENOVATE_FILES: readonly string[] = [
  'renovate.json',
  'renovate.jsonc',
  'renovate.json5',
  '.github/renovate.json',
  '.github/renovate.jsonc',
  '.github/renovate.json5',
  '.gitlab/renovate.json',
  '.gitlab/renovate.jsonc',
  '.gitlab/renovate.json5',
  '.renovaterc',
  '.renovaterc.json',
  '.renovaterc.jsonc',
  '.renovaterc.json5',
];

const VALIDATOR_COMMAND = 'renovate-config-validator';

/**
 * The arguments of `pnpm` that download and run the validator. pnpm has its
 * own minimum age for the releases.
 */
const PNPM_ARGS: readonly string[] = [
  // The dependencies of Renovate that need their install scripts, which pnpm
  // and npm block. Without re2, the check of the regular expressions is not
  // accurate. One flag for each: a list with commas is not safe in the shell
  // of Windows.
  '--allow-build=core-js-pure',
  '--allow-build=dtrace-provider',
  '--allow-build=protobufjs',
  '--allow-build=re2',
  'dlx',
  '--package',
  'renovate',
  VALIDATOR_COMMAND,
];

/**
 * The arguments of `npx` that download and run the validator.
 */
const NPX_ARGS: readonly string[] = [
  '--yes',
  // The same scripts as for pnpm.
  '--allow-scripts=core-js-pure',
  '--allow-scripts=dtrace-provider',
  '--allow-scripts=protobufjs',
  '--allow-scripts=re2',
  // Days: a harmful release is usually found and removed in its first hours.
  '--min-release-age=1',
  '--package',
  'renovate@latest',
  VALIDATOR_COMMAND,
];

/**
 * How long to wait for the version of Renovate, in milliseconds.
 */
const VERSION_TIMEOUT = 10_000;

const VALIDATOR_ARGS: readonly string[] = [
  // Fail too when the configuration needs a migration.
  '--strict',
  // The file is the configuration of a repository, not of a Renovate server.
  '--no-global',
];

/**
 * The help text of the `validate config renovate` command.
 */
export const VALIDATE_CONFIG_RENOVATE_HELP: string = [
  'Usage: rites validate config renovate [config file] [options]',
  '',
  'Validates the Renovate configuration of the current folder, or a given file inside it, with "renovate-config-validator --strict".',
  'Without a file, it looks in the places that Renovate documents, such as renovate.json and .github/renovate.json5.',
  'It uses the "renovate-config-validator" command, or downloads it with "pnpm", or with "npx" when pnpm is not installed.',
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate config renovate',
  '  rites validate config renovate default.json',
  '  rites validate config renovate package.json',
].join('\n');

/**
 * Says whether `package.json` has a Renovate configuration or presets.
 *
 * @returns Whether it has the `renovate` or the `renovate-config` field.
 */
function hasPackageConfig(): boolean {
  if (!existsSync('package.json')) return false;
  let content: unknown;
  try {
    content = JSON.parse(readInsideCwd('package.json'));
  } catch (error) {
    throw new Error(
      `Could not read package.json: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  return (
    typeof content === 'object' &&
    content !== null &&
    ('renovate' in content || 'renovate-config' in content)
  );
}

/**
 * Finds what the validator has to check.
 *
 * @param positionals - The positional arguments from the command line.
 * @returns The arguments with the file: none when the configuration is in
 * `package.json`, and `undefined` when there is no configuration.
 */
export function findTarget(
  positionals: readonly string[],
): string[] | undefined {
  const found = RENOVATE_FILES.find((file) => existsSync(file));
  if (found === undefined && positionals.length === 0) {
    return hasPackageConfig() ? [] : undefined;
  }

  const file = resolveConfigFile(positionals, found ?? '');
  if (file !== 'package.json') return [file];
  // With its path, the validator would read all of package.json as the
  // configuration. It reads only the right fields without a path.
  if (hasPackageConfig()) return [];
  throw new Error(
    'package.json has no "renovate" or "renovate-config" field to check.',
  );
}

/**
 * Reads the version that a command prints.
 *
 * @param command - The name of the command.
 * @param commandArgs - Its arguments.
 * @returns The version, or `undefined` when the command fails or is too slow.
 */
function readVersion(
  command: string,
  commandArgs: readonly string[],
): string | undefined {
  const { args, file, shell } = commandCall(command, commandArgs);
  const result = spawnSync(file, args, {
    encoding: 'utf8',
    shell,
    timeout: VERSION_TIMEOUT,
  });
  // The command is missing, or took too long: the caller says so.
  return result.error ? undefined : /^\d+\.\d+\.\d+$/m.exec(result.stdout)?.[0];
}

/**
 * Reads the major of an exact version.
 *
 * @param version - A version, such as `45.1.0`.
 * @returns The major, such as `45`.
 */
function readMajor(version: string): number {
  return Number(version.split('.', 1)[0]);
}

/**
 * Warns when the installed validator is of an older major than the latest
 * one. Renovate has several releases each day, so a warning for each of them
 * would never go away. Never fails the check.
 */
function warnIfOutdated(): void {
  const installed = readVersion(VALIDATOR_COMMAND, ['--version']);
  const latest = readVersion('npm', ['view', 'renovate@latest', 'version']);
  if (installed === undefined || latest === undefined) {
    printWarning('Could not check whether the installed Renovate is outdated.');

    return;
  }
  if (readMajor(installed) < readMajor(latest)) {
    printWarning(
      `The installed Renovate is outdated: ${installed} -> ${latest}. It may refuse newer options. Update the "renovate" package.`,
    );
  }
}

/**
 * Chooses how to start the validator: the one in PATH, or a downloaded one
 * through `pnpm`, or through `npx` when pnpm is not installed.
 *
 * @returns The command, and its arguments before the ones of the validator.
 */
function chooseLauncher(): { args: readonly string[]; command: string } {
  if (hasCommand(VALIDATOR_COMMAND)) {
    return { args: [], command: VALIDATOR_COMMAND };
  }
  if (hasCommand('pnpm')) return { args: PNPM_ARGS, command: 'pnpm' };
  requireCommand('npx', {
    reason: `The rite needs it to download Renovate, because "${VALIDATOR_COMMAND}" and "pnpm" are not installed either. Install pnpm, npm, which has npx, or the package "renovate", which has the validator.`,
    url: 'https://nodejs.org/en/download',
  });
  return { args: NPX_ARGS, command: 'npx' };
}

/**
 * Runs the validator in the current folder, with its report shown in the
 * terminal.
 *
 * @param target - The arguments with the file to check.
 * @param env - The environment variables of the validator.
 * @returns The exit code, or 1 when a signal stopped the command.
 */
function runValidator(
  target: readonly string[],
  env: NodeJS.ProcessEnv,
): number {
  const launcher = chooseLauncher();
  const { command } = launcher;
  if (command === VALIDATOR_COMMAND) warnIfOutdated();

  const { args, file, shell } = commandCall(command, [
    ...launcher.args,
    ...VALIDATOR_ARGS,
    ...target,
  ]);
  const result = spawnSync(file, args, {
    env,
    shell,
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (result.error) {
    throw new Error(`Could not run ${command}: ${result.error.message}`, {
      cause: result.error,
    });
  }
  return result.status ?? 1;
}

/**
 * Checks the configuration in `package.json`. Without a path, the validator
 * also checks any `config.js` of the folder, as the settings of a Renovate
 * server, so this gives it empty settings instead. Keeps the ones that the
 * person chose with `RENOVATE_CONFIG_FILE`.
 *
 * @returns The exit code of the validator.
 */
function validatePackageConfig(): number {
  if (process.env['RENOVATE_CONFIG_FILE'] !== undefined) {
    return runValidator([], process.env);
  }
  const folder = mkdtempSync(path.join(tmpdir(), 'rites-renovate-'));
  try {
    const settings = path.join(folder, 'config.json');
    writeFileSync(settings, '{}');
    return runValidator([], {
      ...process.env,
      RENOVATE_CONFIG_FILE: settings,
    });
  } finally {
    rmSync(folder, { force: true, recursive: true });
  }
}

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

  const target = findTarget(positionals);
  if (target === undefined) {
    printWarning(
      'No Renovate configuration found, so there is nothing to check. If you have one, pass its path.',
    );

    return 0;
  }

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
