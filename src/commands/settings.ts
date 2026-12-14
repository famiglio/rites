/**
 * @file The `rites settings ruleset` command: shows the ruleset file that the
 * workflows of the current folder call for, and the GitHub settings that the
 * repository does not hold in its files. `--write` writes the ruleset file;
 * `--apply` applies the settings and the committed ruleset on GitHub. Stops
 * first when `gh` or `git` is not installed, except with `--write`. With
 * `--write`, it writes the ruleset file; with `--apply`, it changes the
 * repository on GitHub.
 */

import process from 'node:process';
import { parseArgs } from 'node:util';

import { assertInstalled, createRunner } from '../run-program.js';
import { applyRepositorySettings } from '../settings/repository-settings.js';
import { RULESET_FILE, writeRulesetFile } from '../settings/write-ruleset.js';

/**
 * The help text of the `settings` command.
 */
export const SETTINGS_HELP: string = [
  'Usage: rites settings ruleset [--write | --apply]',
  '',
  'Shows .github/rulesets/protect-default-branch.json as the workflows of the',
  'current folder call for it: the default branch rules, and one required',
  'check for each job that runs on every pull request. Then shows the GitHub',
  'settings that the repository does not hold in its files: squash merges',
  'only, private vulnerability reporting, Dependabot alerts, secret scanning',
  'and CodeQL on a public repository, the dependencies and blocked labels,',
  'and the ruleset.',
  '',
  'Needs the GitHub CLI (gh) and Git, except with --write, and stops when one',
  'is not installed. --apply needs admin access, a ruleset file up to date',
  'with the workflows, and a checkout on the default branch, up to date with',
  'GitHub.',
  '',
  'Options:',
  '  --write     Write the ruleset file, and change nothing on GitHub',
  '  --apply     Apply the settings and the committed ruleset on GitHub',
  '  -h, --help  Show this help',
].join('\n');

/**
 * Prints a line of the output.
 *
 * @param message - The line to print.
 */
function log(message: string): void {
  console.log(message);
}

/**
 * Prints a warning on the standard error.
 *
 * @param message - The warning, without its `Warning:` prefix.
 */
function warn(message: string): void {
  console.warn(`Warning: ${message}`);
}

/**
 * Runs the `settings` command with its arguments.
 *
 * @param args - The arguments after `settings`.
 * @returns The exit code.
 */
export async function runSettings(args: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: {
      apply: { type: 'boolean' },
      write: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    console.log(SETTINGS_HELP);

    return 0;
  }

  const [target, ...extra] = positionals;

  if (target !== 'ruleset' || extra.length > 0) {
    console.error(
      `rites settings: ${target === undefined ? 'name what to set' : `unknown target "${[target, ...extra].join(' ')}"`}.\n\n${SETTINGS_HELP}`,
    );

    return 1;
  }

  const isWrite = values.write === true;
  const isApply = values.apply === true;

  if (isWrite && isApply) {
    console.error(
      `rites settings ruleset: use --write or --apply, not both. Merge the written file through a pull request, then apply it.\n\n${SETTINGS_HELP}`,
    );

    return 1;
  }

  const cwd = process.cwd();
  const { isUpToDate } = await writeRulesetFile({
    root: cwd,
    write: isWrite,
    log,
    warn,
  });

  if (isWrite) {
    return 0;
  }

  if (isApply && !isUpToDate) {
    console.error(
      `rites settings ruleset: ${RULESET_FILE} is not up to date with the workflows. Run with --write, and merge the file through a pull request first. Nothing was changed.`,
    );

    return 1;
  }

  assertInstalled('settings ruleset', ['gh', 'git']);

  if (!isUpToDate) {
    warn(
      `${RULESET_FILE} is not up to date with the workflows. A real run stops here.`,
    );
  }

  log('');
  applyRepositorySettings({
    apply: isApply,
    cwd,
    gh: createRunner('gh', cwd),
    git: createRunner('git', cwd),
    log,
    warn,
  });

  if (!isApply) {
    console.log(
      '\nNothing was changed. Run with --write to write the ruleset file, or with --apply to apply.',
    );
  }

  return 0;
}
