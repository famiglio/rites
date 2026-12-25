/**
 * @file The steps of `rites sync version pnpm`, with the calls to pnpm as
 * arguments, so that the tests do not run it.
 */

import { EXIT_CODES } from '../../../../lib/exit-codes/exit-codes.js';
import type { VersionReport } from '../../../../lib/version-report.js';
import { print } from '../../../../output/print.js';
import { printError } from '../../../../output/print-error.js';
import { printHint } from '../../../../output/print-hint.js';
import { printJson } from '../../../../output/print-json.js';
import { printSuccess } from '../../../../output/print-success.js';
import { printWarning } from '../../../../output/print-warning.js';
import type { DistTags } from './dist-tags.js';
import { parseOptions } from './parse-options.js';
import { planPnpmVersion } from './plan-pnpm-version.js';
import { readPnpmVersion } from './read-pnpm-version.js';
import { SYNC_VERSION_PNPM_HELP } from './sync-version-pnpm-help.js';
import { updateAndCheck } from './update-and-check.js';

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
 * Checks the version, or updates it with `--fix`, and prints the result.
 *
 * @param options - What the run uses.
 * @returns The exit code: 1 when the version is wrong, and stays so. An error
 * means a wrong use, or a check that could not run.
 */
export function run(options: RunOptions): number {
  // 1. Read the command line, and the version of the project.
  const { args, loadRunning, loadTags, update } = options;
  const { allowMajor, fix, help, json } = parseOptions(args);
  if (help) {
    print(SYNC_VERSION_PNPM_HELP);
    return 0;
  }

  const current = readPnpmVersion();

  // 2a. For a tool: print only the JSON.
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

  // 2b. For a person: say first which pnpm really runs.
  const running = loadRunning();
  print(`📦 pnpm ${running} runs in this project.`);
  if (current !== undefined && running !== current) {
    printWarning(
      `packageManager has pnpm@${current} instead. Check that pnpm can switch versions by itself, or install that version.`,
    );
  }

  // 3. Compare the project with the latest release.
  const { expected, newerMajor } = planPnpmVersion(current, loadTags(), {
    allowMajor,
  });
  const change = `packageManager: ${current === undefined ? 'missing' : `pnpm@${current}`} -> pnpm@${expected}`;

  // 4. Show the change, and make it with --fix.
  let exitCode: number = EXIT_CODES.ok;
  if (current === expected) {
    printSuccess(`pnpm ${expected} is up to date.`);
  } else if (fix) {
    updateAndCheck(expected, update);
    printSuccess(`Updated:\n  ${change}`);
  } else {
    printError(`Outdated:\n  ${change}`);
    printHint('Run this command again with --fix to update.');
    exitCode = EXIT_CODES.problem;
  }

  // 5. A newer major is news, and not a problem.
  if (newerMajor !== undefined) {
    printWarning(
      `pnpm ${newerMajor} is available. A new major can break things: read its release notes, then run this command again with --fix --allow-major.`,
    );
  }
  return exitCode;
}
