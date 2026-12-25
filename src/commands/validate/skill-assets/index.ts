/**
 * @file The `rites validate skill-assets` command: checks that the skill of
 * each package agrees with the files that the package publishes in `assets/`.
 * Only reads files: the text of a skill needs a person, so there is no `--fix`.
 */

import { realpathSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { print } from '../../../output/print.js';
import { printError } from '../../../output/print-error.js';
import { printSuccess } from '../../../output/print-success.js';
import { printWarning } from '../../../output/print-warning.js';
import { toRelative } from '../skills/find/to-relative.js';
import { findPackages } from './find-packages.js';
import { findProblems } from './find-problems.js';
import { readSkills } from './read-skills.js';
import { VALIDATE_SKILL_ASSETS_HELP } from './validate-skill-assets-help.js';

/**
 * Runs the `validate skill-assets` command with its arguments, and prints the
 * problems of each package.
 *
 * @param args - The arguments after `rites validate skill-assets`.
 * @returns The exit code: 1 when a skill and its package disagree.
 */
export function runValidateSkillAssets(args: readonly string[]): number {
  // 1. Read the command line.
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args: [...args],
    options: { help: { default: false, short: 'h', type: 'boolean' } },
  });
  if (values.help) {
    print(VALIDATE_SKILL_ASSETS_HELP);

    return 0;
  }

  // 2. Check each package that has a skill. The others can keep in assets/
  // files that are not for agents, such as images.
  const base = realpathSync(process.cwd());
  let checked = 0;
  let isFailed = false;
  for (const root of findPackages(positionals)) {
    const skill = readSkills(root);
    if (skill === undefined) continue;
    checked += 1;
    for (const problem of findProblems(root, skill)) {
      isFailed = true;
      printError(`${toRelative(base, root) || '.'}: ${problem}`);
    }
  }

  // 3. Say how it went.
  if (isFailed) return 1;
  if (checked === 0) {
    printWarning('No package has a skill, so there is nothing to check.');
  } else {
    printSuccess(
      `Every skill agrees with the assets of its package (${checked}).`,
    );
  }

  return 0;
}
