/**
 * @file The `rites sync version node` command: compares the Node.js version
 * of `.nvmrc` and `engines.node` of `package.json` in the current folder with
 * the latest release. Checks by default; writes or creates both with `--fix`.
 * Looks at every release, or only at LTS ones with `--lts`. Stays in the same
 * major, unless `--allow-major` allows a newer one.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { EXIT_CODES, withExitCodes } from '../lib/exit-codes.js';
import type { VersionReport, VersionStatus } from '../lib/version-report.js';
import {
  print,
  printError,
  printJson,
  printSuccess,
  printWarning,
} from '../output.js';

const RELEASES_URL = 'https://nodejs.org/dist/index.json';

/**
 * The help text of the `sync version node` command.
 */
export const SYNC_VERSION_NODE_HELP: string = [
  'Usage: rites sync version node [options]',
  '',
  'Checks .nvmrc and engines.node in package.json against the latest Node.js release.',
  'Checks by default and exits with 1 when a version is outdated.',
  'Stays in the same major unless --allow-major allows a newer one.',
  'With --fix, updates or creates both files.',
  '',
  'Options:',
  '      --lts             Accept only LTS releases',
  '      --allow-major     Allow a newer major version',
  '      --fix             Update .nvmrc and package.json instead of only checking',
  '      --json            Print the result as JSON, for scripts and other tools',
  '  -h, --help            Show this help',
  '',
  'Exit codes:',
  '  0  No problem, or --fix solved it',
  '  1  A version is outdated, missing or different',
  '  2  Wrong use, such as an unknown option',
  '  3  The check could not run',
  '',
  'Examples:',
  '  rites sync version node',
  '  rites sync version node --lts',
  '  rites sync version node --lts --fix',
  '  rites sync version node --lts --json',
].join('\n');

/**
 * A release, as nodejs.org lists it.
 */
export interface NodeRelease {
  /**
   * The codename of the LTS line, or `false` when the release is not LTS.
   */
  readonly lts: string | false;
  /**
   * The version, such as `v26.15.0`.
   */
  readonly version: string;
}

/**
 * The versions that the project declares.
 */
export interface NodeVersions {
  /**
   * The range of `engines.node`, such as `>=26`.
   */
  readonly engines: string | undefined;
  /**
   * The content of `.nvmrc`, such as `26.15.0`, or `undefined` when missing.
   */
  readonly nvmrc: string | undefined;
}

/**
 * What the project should declare, and the newer major, if there is one.
 */
export interface NodeVersionPlan {
  readonly expected: { readonly engines: string; readonly nvmrc: string };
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
  /**
   * Whether to accept only LTS releases.
   */
  readonly lts: boolean;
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
 * @param version - A version, such as `26.15.0` or `v26.15.0`.
 * @returns The major, or `undefined` for an alias, a range or a prerelease.
 */
function parseMajor(version: string): number | undefined {
  const major = /^v?(\d+)\.\d+\.\d+$/.exec(version)?.[1];
  return major === undefined ? undefined : Number(major);
}

/**
 * Finds the versions that the project should declare.
 *
 * @param nvmrc - The current version of `.nvmrc`, or `undefined` when missing.
 * @param releases - The releases of Node.js, in any order.
 * @param options - Which releases to accept.
 * @returns The expected versions, and the newer major.
 */
export function planNodeVersion(
  nvmrc: string | undefined,
  releases: readonly NodeRelease[],
  options: PlanOptions,
): NodeVersionPlan {
  const exactVersions = releases
    .filter((release) => !options.lts || release.lts !== false)
    .map((release) => release.version.replace(/^v/, ''))
    .filter((version) => parseMajor(version) !== undefined)
    .toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true }));

  if (nvmrc === undefined) {
    const latest = exactVersions.at(-1);
    const target = latest === undefined ? undefined : parseMajor(latest);
    if (latest === undefined || target === undefined) {
      throw new Error(`Node.js has no ${options.lts ? 'LTS ' : ''}release.`);
    }
    return {
      expected: { engines: `>=${target}`, nvmrc: latest },
      newerMajor: undefined,
    };
  }

  const current = parseMajor(nvmrc);
  if (current === undefined) {
    throw new Error(
      `.nvmrc must hold an exact version, such as 26.15.0, not "${nvmrc}".`,
    );
  }

  const versions = exactVersions.filter(
    (version) => (parseMajor(version) ?? 0) >= current,
  );
  const newest = parseMajor(versions.at(-1) ?? '') ?? current;
  const target = options.allowMajor ? newest : current;
  const latest = versions.findLast((version) => parseMajor(version) === target);
  if (latest === undefined) {
    throw new Error(
      `Node.js ${target} has no ${options.lts ? 'LTS ' : ''}release.`,
    );
  }

  return {
    expected: { engines: `>=${target}`, nvmrc: latest },
    newerMajor: newest > target ? newest : undefined,
  };
}

/**
 * Reads the versions that a project declares in the current folder.
 *
 * @returns The declared versions.
 */
export function readNodeVersions(): NodeVersions {
  const manifest = readPackageJson();
  const rawEngines = manifest['engines'];
  const engines =
    typeof rawEngines === 'object' &&
    rawEngines !== null &&
    !Array.isArray(rawEngines) &&
    // The checks above prove `rawEngines` is a non-null, non-array object.
    typeof (rawEngines as Record<string, unknown>)['node'] === 'string'
      ? // The check above proves `rawEngines['node']` is a string.
        ((rawEngines as Record<string, unknown>)['node'] as string)
      : undefined;

  let nvmrc: string | undefined;
  try {
    nvmrc = readFileSync('.nvmrc', 'utf8').trim();
  } catch (error) {
    // Without .nvmrc, the command checks or creates it from the latest release.
    if (!isNotFound(error)) throw error;
  }
  return { engines, nvmrc };
}

/**
 * Writes the versions of a project in the current folder, and keeps the rest
 * of `package.json`.
 *
 * @param versions - The versions to write.
 */
export function writeNodeVersions(versions: NodeVersionPlan['expected']): void {
  const manifest = readPackageJson();
  const rawEngines = manifest['engines'];
  const existingEngines =
    typeof rawEngines === 'object' &&
    rawEngines !== null &&
    !Array.isArray(rawEngines)
      ? // The checks above prove `rawEngines` is a plain object.
        (rawEngines as Record<string, unknown>)
      : {};
  manifest['engines'] = { ...existingEngines, node: versions.engines };
  writeFileSync('package.json', `${JSON.stringify(manifest, undefined, 2)}\n`);
  writeFileSync('.nvmrc', `${versions.nvmrc}\n`);
}

/**
 * Says whether a value is a release.
 *
 * @param value - Any value.
 * @returns Whether it has the fields of a release.
 */
function isRelease(value: unknown): value is NodeRelease {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    typeof value.version === 'string' &&
    'lts' in value &&
    (value.lts === false || typeof value.lts === 'string')
  );
}

/**
 * Checks the list of releases that nodejs.org sends.
 *
 * @param data - The content of the answer.
 * @returns The same list, when every release is valid.
 */
export function parseReleases(data: unknown): NodeRelease[] {
  if (Array.isArray(data) && data.length > 0 && data.every(isRelease)) {
    return data;
  }
  throw new Error(`${RELEASES_URL} did not send a list of releases.`);
}

/**
 * Downloads the list of releases.
 *
 * @returns Every release, prereleases included, newest first.
 */
async function fetchReleases(): Promise<NodeRelease[]> {
  let response: Response;
  try {
    response = await fetch(RELEASES_URL, {
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${RELEASES_URL} did not answer: ${reason}`, {
      cause: error,
    });
  }
  if (!response.ok) {
    throw new Error(`${RELEASES_URL} answered ${response.status}.`);
  }
  return parseReleases(await response.json());
}

/**
 * Says what is wrong with the versions of a project.
 *
 * @param current - The versions that the project declares.
 * @param expected - The versions that it should declare.
 * @returns `mismatch` when `engines.node` is not for the major of `.nvmrc`,
 * even if one of them is outdated too.
 */
export function nodeStatus(
  current: NodeVersions,
  expected: NodeVersionPlan['expected'],
): VersionStatus {
  const { engines, nvmrc } = current;
  if (
    engines !== undefined &&
    nvmrc !== undefined &&
    engines !== `>=${parseMajor(nvmrc)}`
  ) {
    return 'mismatch';
  }
  return engines === expected.engines && nvmrc === expected.nvmrc
    ? 'ok'
    : 'outdated';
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
   * Gives the list of releases. Tests use a fixed one.
   */
  readonly loadReleases: () => Promise<readonly NodeRelease[]>;
}

/**
 * Checks the versions, or updates them with `--fix`, and prints the result.
 *
 * @param options - What the run uses.
 * @returns The exit code: 1 when a version is wrong, and stays so. An error
 * means a wrong use, or a check that could not run.
 */
export async function run(options: RunOptions): Promise<number> {
  const { args, loadReleases } = options;
  const { values } = parseArgs({
    args: [...args],
    options: {
      'allow-major': { default: false, type: 'boolean' },
      fix: { default: false, type: 'boolean' },
      help: { default: false, short: 'h', type: 'boolean' },
      json: { default: false, type: 'boolean' },
      lts: { default: false, type: 'boolean' },
    },
  });

  if (values.help) {
    print(SYNC_VERSION_NODE_HELP);
    return 0;
  }

  const current = readNodeVersions();
  const releases = await loadReleases();
  const { expected, newerMajor } = planNodeVersion(current.nvmrc, releases, {
    allowMajor: values['allow-major'],
    lts: values.lts,
  });

  if (values.json) {
    const status = nodeStatus(current, expected);
    const fixed = status !== 'ok' && values.fix;
    if (fixed) writeNodeVersions(expected);
    printJson({
      tool: 'node',
      current: {
        '.nvmrc': current.nvmrc ?? null,
        'engines.node': current.engines ?? null,
      },
      latest: expected.nvmrc,
      newerMajor: newerMajor ?? null,
      status,
      fixed,
    } satisfies VersionReport);
    return status === 'ok' || fixed ? EXIT_CODES.ok : EXIT_CODES.problem;
  }

  const changes = [
    current.nvmrc !== expected.nvmrc &&
      `.nvmrc: ${current.nvmrc ?? 'missing'} -> ${expected.nvmrc}`,
    current.engines !== expected.engines &&
      `engines.node: ${current.engines ?? 'missing'} -> ${expected.engines}`,
  ].filter((change) => change !== false);

  let exitCode: number = EXIT_CODES.ok;
  if (changes.length === 0) {
    print(`Node.js ${expected.nvmrc} is up to date.`);
  } else if (values.fix) {
    writeNodeVersions(expected);
    printSuccess(`Updated:\n  ${changes.join('\n  ')}`);
  } else {
    printError(`Outdated:\n  ${changes.join('\n  ')}`);
    printError('Run this command again with --fix to update.');
    exitCode = EXIT_CODES.problem;
  }

  if (newerMajor === undefined) return exitCode;
  const isLts = releases.some(
    (release) =>
      release.lts !== false && parseMajor(release.version) === newerMajor,
  );
  printWarning(
    `Node.js ${newerMajor} is available${isLts ? ' (LTS)' : ', but it is not LTS yet'}. A new major can break things: read its release notes, then run this command again with --fix --allow-major.`,
  );
  return exitCode;
}

/**
 * Runs the `sync version node` command with its arguments.
 *
 * @param args - The arguments after `rites sync version node`.
 * @returns The exit code.
 */
export async function runSyncVersionNode(
  args: readonly string[],
): Promise<number> {
  return withExitCodes(() => run({ args, loadReleases: fetchReleases }));
}
