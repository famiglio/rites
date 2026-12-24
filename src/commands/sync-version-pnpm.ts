/**
 * @file The `rites sync version pnpm` command: compares the pnpm version of
 * `packageManager` in `package.json` of the current folder with the latest
 * release, which `pnpm view` gives. Checks by default; updates with
 * `pnpm self-update` with `--fix`, which changes `pnpm-lock.yaml` too, and the
 * pnpm of the computer. Stays in the same major, unless `--allow-major` allows
 * a newer one.
 *
 * The check never writes `pnpm-lock.yaml`. But when the file has no
 * `packageManagerDependencies`, `pnpm run` adds them as it starts, before this
 * command, as every pnpm command does that switches to `packageManager`.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { parseArgs } from 'node:util';

import { commandCall } from '../lib/command-call.js';
import { EXIT_CODES, withExitCodes } from '../lib/exit-codes.js';
import { requireCommand } from '../lib/require-command.js';
import type { VersionReport } from '../lib/version-report.js';
import {
  print,
  printError,
  printJson,
  printSuccess,
  printWarning,
} from '../output.js';

/**
 * The help text of the `sync version pnpm` command.
 */
export const SYNC_VERSION_PNPM_HELP: string = [
  'Usage: rites sync version pnpm [options]',
  '',
  'Checks packageManager in package.json against the latest pnpm release.',
  'Checks by default and exits with 1 when the version is outdated.',
  'Stays in the same major unless --allow-major allows a newer one.',
  'With --fix, updates packageManager with "pnpm self-update".',
  '',
  'Options:',
  '      --allow-major     Allow a newer major version',
  '      --fix             Update packageManager instead of only checking',
  '      --json            Print the result as JSON, for scripts and other tools',
  '  -h, --help            Show this help',
  '',
  'Exit codes:',
  '  0  No problem, or --fix solved it',
  '  1  The version is outdated or missing',
  '  2  Wrong use, such as an unknown option',
  '  3  The check could not run',
  '',
  'Examples:',
  '  rites sync version pnpm',
  '  rites sync version pnpm --fix',
  '  rites sync version pnpm --fix --allow-major',
  '  rites sync version pnpm --json',
].join('\n');

/**
 * The tags of pnpm on the registry, such as `latest` and `latest-12`, with the
 * version of each.
 */
export type DistTags = Readonly<Record<string, string>>;

/**
 * What the project should declare, and the newer major, if there is one.
 */
export interface PnpmVersionPlan {
  /**
   * The exact version, such as `12.29.0`.
   */
  readonly expected: string;
  readonly newerMajor: number | undefined;
}

/**
 * Which releases to accept.
 */
export interface PlanOptions {
  /**
   * Whether to move to the newest major.
   */
  readonly allowMajor: boolean;
}

/**
 * The parsed options of the command line.
 */
interface CommandOptions {
  readonly allowMajor: boolean;
  readonly fix: boolean;
  readonly help: boolean;
  readonly json: boolean;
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
 * Reads `package.json` in the current folder as a JSON object.
 *
 * @returns The parsed fields of `package.json`.
 */
function readPackageJson(): Record<string, unknown> {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync('package.json', 'utf8'));
  } catch (error) {
    if (isNotFound(error)) {
      throw new Error('package.json does not exist in the current folder.', {
        cause: error,
      });
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read package.json: ${reason}`, { cause: error });
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('package.json must hold a JSON object.');
  }
  // The check above ensures `data` is a non-null, non-array object.
  return data as Record<string, unknown>;
}

/**
 * Reads the major of an exact version.
 *
 * @param version - A text, such as `12.29.0`.
 * @returns The major, or `undefined` for a tag, a range or a prerelease.
 */
function parseMajor(version: string): number | undefined {
  const major = /^(\d+)\.\d+\.\d+$/.exec(version)?.[1];
  return major === undefined ? undefined : Number(major);
}

/**
 * Finds the version that the project should declare.
 *
 * @param current - What `packageManager` holds now, such as `12.28.0`, or
 * `undefined` when missing.
 * @param tags - What the registry lists, such as `latest-12`.
 * @param options - Whether a newer major is allowed.
 * @returns The expected version, never older than the current one, and the
 * newer major.
 */
export function planPnpmVersion(
  current: string | undefined,
  tags: DistTags,
  options: PlanOptions,
): PnpmVersionPlan {
  const currentMajor = current === undefined ? undefined : parseMajor(current);
  if (current !== undefined && currentMajor === undefined) {
    throw new Error(
      `packageManager must hold an exact version, such as pnpm@12.29.0, not "pnpm@${current}".`,
    );
  }

  const newestTag = tags['latest'];
  const newestMajor = parseMajor(newestTag ?? '');
  if (newestTag === undefined || newestMajor === undefined) {
    throw new Error('The registry has no "latest" release of pnpm.');
  }

  if (current === undefined || currentMajor === undefined) {
    return { expected: newestTag, newerMajor: undefined };
  }

  const hasNewerMajor = newestMajor > currentMajor;
  const tag =
    hasNewerMajor && options.allowMajor ? 'latest' : `latest-${currentMajor}`;
  const latest = tags[tag];
  if (latest === undefined || parseMajor(latest) === undefined) {
    throw new Error(`The registry has no "${tag}" release of pnpm.`);
  }

  const isOlder = latest.localeCompare(current, 'en', { numeric: true }) < 0;
  return {
    expected: isOlder ? current : latest,
    newerMajor: hasNewerMajor && !options.allowMajor ? newestMajor : undefined,
  };
}

/**
 * Reads the version of pnpm that the project in the current folder declares.
 *
 * @returns The version in `packageManager`, without its hash, or `undefined`
 * when `packageManager` is missing.
 */
export function readPnpmVersion(): string | undefined {
  const manifest = readPackageJson();
  const packageManager = manifest['packageManager'];
  if (packageManager === undefined) return undefined;
  const version =
    typeof packageManager === 'string'
      ? /^pnpm@([^+]+)/.exec(packageManager)?.[1]
      : undefined;
  if (version === undefined) {
    throw new Error(
      `packageManager in package.json must be pnpm with an exact version, such as pnpm@12.29.0. Found ${String(packageManager)}.`,
    );
  }
  return version;
}

/**
 * Writes `packageManager` in `package.json` of the current folder.
 *
 * @param version - The exact version to write.
 */
function writePnpmVersion(version: string): void {
  const manifest = readPackageJson();
  manifest['packageManager'] = `pnpm@${version}`;
  writeFileSync('package.json', `${JSON.stringify(manifest, undefined, 2)}\n`);
}

/**
 * Checks the tags that `pnpm view` prints.
 *
 * @param output - The JSON that the command prints.
 * @returns The tags, when every one has a version.
 */
export function parseDistTags(output: string): DistTags {
  let data: unknown;
  try {
    data = JSON.parse(output);
  } catch (error) {
    throw new Error('pnpm view did not print valid JSON.', { cause: error });
  }
  if (
    typeof data === 'object' &&
    data !== null &&
    !Array.isArray(data) &&
    Object.values(data).every((version) => typeof version === 'string')
  ) {
    // The checks above prove that it is an object with only texts.
    return data as DistTags;
  }
  throw new Error('pnpm view did not print the tags of pnpm.');
}

/**
 * Reads the pnpm version from `npm_config_user_agent`.
 *
 * @param userAgent - A value such as `pnpm/12.29.0 npm/? node/? linux x64`.
 * @returns The version, or `undefined` when another package manager ran.
 */
export function parseUserAgent(userAgent = ''): string | undefined {
  return /^pnpm\/(\d+\.\d+\.\d+(?:-[\w.-]+)?)\b/.exec(userAgent)?.[1];
}

/**
 * Builds an environment where pnpm neither switches versions nor edits
 * `pnpm-lock.yaml` with `packageManagerDependencies` during read-only checks.
 *
 * @param env - The base environment.
 * @returns A copy with package manager version management disabled.
 */
function readOnlyPnpmEnv(
  env: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  return {
    ...env,
    npm_config_manage_package_manager_versions: 'false',
    pnpm_config_manage_package_manager_versions: 'false',
  };
}

/**
 * Asks the registry for the tags of pnpm, using the settings of the current
 * folder.
 *
 * @param env - The environment variables for the pnpm command.
 * @returns Every tag, with its version.
 */
export function viewDistTags(env: NodeJS.ProcessEnv = process.env): DistTags {
  const { args, file, shell } = commandCall('pnpm', [
    'view',
    'pnpm',
    'dist-tags',
    '--json',
  ]);
  const { error, status, stderr, stdout } = spawnSync(file, args, {
    encoding: 'utf8',
    env: readOnlyPnpmEnv(env),
    shell,
    timeout: 30_000,
  });
  if (error) {
    throw new Error(`Could not run pnpm view: ${error.message}`, {
      cause: error,
    });
  }
  if (status !== 0) {
    // With --json, pnpm prints its errors on stdout.
    throw new Error(`pnpm view failed:\n${`${stderr}${stdout}`.trim()}`);
  }
  return parseDistTags(stdout);
}

/**
 * Finds the pnpm version that runs this command, without editing the project.
 *
 * @param env - The environment variables to inspect and pass to pnpm.
 * @returns The version, such as `12.29.0`.
 */
export function readRunningVersion(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const fromAgent = parseUserAgent(env['npm_config_user_agent']);
  if (fromAgent !== undefined) return fromAgent;
  const { args, file, shell } = commandCall('pnpm', ['--version']);
  return execFileSync(file, args, {
    cwd: tmpdir(),
    encoding: 'utf8',
    env: readOnlyPnpmEnv(env),
    shell,
  }).trim();
}

/**
 * Updates pnpm in the current folder and on the computer.
 *
 * @param version - The exact version to move to.
 * @param isJson - Whether the standard output is only for JSON. The output of
 * pnpm then goes to the standard error.
 */
function selfUpdate(version: string, isJson: boolean): void {
  const { args, file, shell } = commandCall('pnpm', ['self-update', version]);
  execFileSync(file, args, {
    shell,
    stdio: ['inherit', isJson ? process.stderr.fd : 'inherit', 'inherit'],
  });
  if (readPnpmVersion() === undefined) {
    writePnpmVersion(version);
  }
}

/**
 * Reads the options of the command line.
 *
 * @param args - The arguments after `rites sync version pnpm`.
 * @returns The parsed options, with defaults applied.
 */
function parseOptions(args: readonly string[]): CommandOptions {
  const { values } = parseArgs({
    args: [...args],
    options: {
      'allow-major': { default: false, type: 'boolean' },
      fix: { default: false, type: 'boolean' },
      help: { default: false, short: 'h', type: 'boolean' },
      json: { default: false, type: 'boolean' },
    },
  });
  return {
    allowMajor: values['allow-major'],
    fix: values.fix,
    help: values.help,
    json: values.json,
  };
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
   * Gives the tags of pnpm. Tests use fixed ones.
   */
  readonly loadTags: () => DistTags;
  /**
   * Gives the version of pnpm that runs in the project. Tests use a fixed one.
   */
  readonly loadRunning: () => string;
  /**
   * Moves the project to a version. Tests do not run pnpm.
   */
  readonly update: (version: string) => void;
}

/**
 * Moves the project to a version, and checks that it has it.
 *
 * @param version - The exact version to move to.
 * @param update - What moves the project.
 */
function updateAndCheck(version: string, update: RunOptions['update']): void {
  update(version);
  const updated = readPnpmVersion();
  if (updated !== version) {
    throw new Error(
      `pnpm self-update left ${updated === undefined ? 'nothing' : `pnpm@${updated}`} in packageManager, instead of pnpm@${version}. Read its output above.`,
    );
  }
}

/**
 * Checks the version, or updates it with `--fix`, and prints the result.
 *
 * @param options - What the run uses.
 * @returns The exit code: 1 when the version is wrong, and stays so. An error
 * means a wrong use, or a check that could not run.
 */
export function run(options: RunOptions): number {
  const { args, loadRunning, loadTags, update } = options;
  const { allowMajor, fix, help, json } = parseOptions(args);
  if (help) {
    print(SYNC_VERSION_PNPM_HELP);
    return 0;
  }

  const current = readPnpmVersion();
  if (json) {
    const { expected, newerMajor = null } = planPnpmVersion(
      current,
      loadTags(),
      {
        allowMajor,
      },
    );
    const isOk = current === expected;
    const fixed = !isOk && fix;
    if (fixed) updateAndCheck(expected, update);
    printJson({
      tool: 'pnpm',
      current: { packageManager: current ?? null },
      latest: expected,
      newerMajor,
      status: isOk ? 'ok' : 'outdated',
      fixed,
    } satisfies VersionReport);
    return isOk || fixed ? EXIT_CODES.ok : EXIT_CODES.problem;
  }

  const running = loadRunning();
  print(`pnpm ${running} runs in this project.`);
  if (current !== undefined && running !== current) {
    printWarning(
      `packageManager has pnpm@${current} instead. Check that pnpm can switch versions by itself, or install that version.`,
    );
  }
  const { expected, newerMajor } = planPnpmVersion(current, loadTags(), {
    allowMajor,
  });
  const change = `packageManager: ${current === undefined ? 'missing' : `pnpm@${current}`} -> pnpm@${expected}`;

  let exitCode: number = EXIT_CODES.ok;
  if (current === expected) {
    print(`pnpm ${expected} is up to date.`);
  } else if (fix) {
    updateAndCheck(expected, update);
    printSuccess(`Updated:\n  ${change}`);
  } else {
    printError(`Outdated:\n  ${change}`);
    printError('Run this command again with --fix to update.');
    exitCode = EXIT_CODES.problem;
  }

  if (newerMajor !== undefined) {
    printWarning(
      `pnpm ${newerMajor} is available. A new major can break things: read its release notes, then run this command again with --fix --allow-major.`,
    );
  }
  return exitCode;
}

/**
 * Runs the `sync version pnpm` command with its arguments.
 *
 * @param args - The arguments after `rites sync version pnpm`.
 * @returns The exit code.
 */
export async function runSyncVersionPnpm(
  args: readonly string[],
): Promise<number> {
  return withExitCodes(() => {
    const { help, json } = parseOptions(args);
    if (!help) {
      requireCommand('pnpm', {
        reason: 'The rite needs it to find and install the latest release.',
        url: 'https://pnpm.io/installation',
      });
    }
    return run({
      args,
      loadRunning: () => readRunningVersion(),
      loadTags: () => viewDistTags(),
      update: (version) => {
        selfUpdate(version, json);
      },
    });
  });
}
