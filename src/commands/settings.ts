/**
 * @file The `rites settings` command: `rites settings repo` shows the GitHub
 * settings of the repository in the current folder, and applies them with
 * `--apply`. Stops first when `gh` or `git` is not installed. Runs `gh` and
 * `git`; with `--apply`, it changes the repository on GitHub.
 * `rites settings ruleset` shows the ruleset file that the workflows of the
 * current folder call for, and writes it with `--write`.
 */

import process from 'node:process';
import { parseArgs } from 'node:util';

import { assertInstalled, createRunner } from '../run-program.js';
import { applyRepositorySettings } from '../settings/repository-settings.js';
import { writeRulesetFile } from '../settings/write-ruleset.js';

/**
 * The help text of the `settings` command.
 */
export const SETTINGS_HELP: string = [
  'Usage: rites settings repo [--apply]',
  '       rites settings ruleset [--write]',
  '',
  'Shows the GitHub settings that the repository in the current folder does',
  'not hold in its files, and applies them with --apply: squash merges only,',
  'private vulnerability reporting, Dependabot alerts, secret scanning and',
  'CodeQL on a public repository, the dependencies and blocked labels, and the',
  'ruleset in .github/rulesets/protect-default-branch.json.',
  '',
  'Needs the GitHub CLI (gh) and Git, and stops when one is not installed.',
  '--apply needs admin access, and a checkout on the default branch, up to',
  'date with GitHub.',
  '',
  'ruleset shows .github/rulesets/protect-default-branch.json as the',
  'workflows of the current folder call for it, and writes it with --write:',
  'the default branch rules, and one required check for each job that runs',
  'on every pull request.',
  '',
  'Options:',
  '  --apply     With repo: change the repository, instead of showing it',
  '  --write     With ruleset: write the file, instead of showing it',
  '  -h, --help  Show this help',
].join('\n');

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

  if (target === 'ruleset' && extra.length === 0) {
    if (values.apply === true) {
      console.error(
        `rites settings ruleset: --apply is an option of repo.\n\n${SETTINGS_HELP}`,
      );

      return 1;
    }

    const isWrite = values.write === true;
    const { isUpToDate } = await writeRulesetFile({
      root: process.cwd(),
      write: isWrite,
      log: (message) => {
        console.log(message);
      },
      warn: (message) => {
        console.warn(`Warning: ${message}`);
      },
    });

    if (!isWrite && !isUpToDate) {
      console.log('\nNothing was changed. Run with --write to write it.');
    }

    return 0;
  }

  if (target !== 'repo' || extra.length > 0) {
    console.error(
      `rites settings: ${target === undefined ? 'name what to set' : `unknown target "${[target, ...extra].join(' ')}"`}.\n\n${SETTINGS_HELP}`,
    );

    return 1;
  }

  if (values.write === true) {
    console.error(
      `rites settings repo: --write is an option of ruleset.\n\n${SETTINGS_HELP}`,
    );

    return 1;
  }

  assertInstalled('settings repo', ['gh', 'git']);

  const cwd = process.cwd();
  const isApply = values.apply === true;

  applyRepositorySettings({
    apply: isApply,
    cwd,
    gh: createRunner('gh', cwd),
    git: createRunner('git', cwd),
    log: (message) => {
      console.log(message);
    },
    warn: (message) => {
      console.warn(`Warning: ${message}`);
    },
  });

  if (!isApply) {
    console.log('\nNothing was changed. Run with --apply to apply.');
  }

  return 0;
}
