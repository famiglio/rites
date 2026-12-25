/**
 * @file The steps of `rites sync version node`, with the list of releases as an
 * argument, so that the tests need no network.
 */

import { parseArgs } from 'node:util';

import { EXIT_CODES } from '../../../../lib/exit-codes/exit-codes.js';
import type { VersionReport } from '../../../../lib/version-report.js';
import { print } from '../../../../output/print.js';
import { printError } from '../../../../output/print-error.js';
import { printHint } from '../../../../output/print-hint.js';
import { printJson } from '../../../../output/print-json.js';
import { printSuccess } from '../../../../output/print-success.js';
import { printWarning } from '../../../../output/print-warning.js';
import type { NodeRelease } from './node-release.js';
import { nodeStatus } from './node-status.js';
import { parseMajor } from './parse-major.js';
import { planNodeVersion } from './plan-node-version.js';
import { readNodeVersions } from './read-node-versions.js';
import { SYNC_VERSION_NODE_HELP } from './sync-version-node-help.js';
import { writeNodeVersions } from './write-node-versions.js';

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

  // 1. Read the command line.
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

  // 2. Compare the project with the latest release.
  const current = readNodeVersions();
  const releases = await loadReleases();
  const { expected, newerMajor } = planNodeVersion(current.nvmrc, releases, {
    allowMajor: values['allow-major'],
    lts: values.lts,
  });

  // 3a. For a tool: print only the JSON.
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

  // 3b. For a person: show each change, and make it with --fix.
  const changes = [
    current.nvmrc !== expected.nvmrc &&
      `.nvmrc: ${current.nvmrc ?? 'missing'} -> ${expected.nvmrc}`,
    current.engines !== expected.engines &&
      `engines.node: ${current.engines ?? 'missing'} -> ${expected.engines}`,
  ].filter((change) => change !== false);

  let exitCode: number = EXIT_CODES.ok;
  if (changes.length === 0) {
    printSuccess(`Node.js ${expected.nvmrc} is up to date.`);
  } else if (values.fix) {
    writeNodeVersions(expected);
    printSuccess(`Updated:\n  ${changes.join('\n  ')}`);
  } else {
    printError(`Outdated:\n  ${changes.join('\n  ')}`);
    printHint('Run this command again with --fix to update.');
    exitCode = EXIT_CODES.problem;
  }

  // 4. A newer major is news, and not a problem.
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
