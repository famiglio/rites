/**
 * @file The `rites validate skills` command: checks agent skills against the
 * Agent Skills specification and the skills standard of Famiglio. Looks for
 * every `SKILL.md` in `skills/` by default, or in the given folders, files or
 * globs inside the current folder. Only reads files: names and descriptions
 * need a person, so there is no `--fix`.
 *
 * Skips what `--ignore` matches (a path, or a regular expression when no such
 * path exists) and, with `--include-gitignore`, what Git ignores. Only that
 * flag needs the `git` command.
 *
 * @see {@link https://agentskills.io/specification | Agent Skills specification}
 */

import { realpathSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { requireCommand } from '../../../lib/external-command/require-command.js';
import { print } from '../../../output/print.js';
import { printError } from '../../../output/print-error.js';
import { printSuccess } from '../../../output/print-success.js';
import { printWarning } from '../../../output/print-warning.js';
import { createIgnore } from './find/create-ignore.js';
import { findSkills } from './find/find-skills.js';
import { toRelative } from './find/to-relative.js';
import { SKILL_FILE } from './skill-file-name.js';
import { validateSkill } from './validate-skill.js';
import { VALIDATE_SKILLS_HELP } from './validate-skills-help.js';

/**
 * Runs the `validate skills` command with its arguments, and prints the
 * problems of each skill.
 *
 * @param args - The arguments after `rites validate skills`.
 * @returns The exit code: 1 when a skill is not valid.
 */
export function runValidateSkills(args: readonly string[]): number {
  // 1. Read the command line.
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args: [...args],
    options: {
      help: { default: false, short: 'h', type: 'boolean' },
      ignore: { default: [], multiple: true, type: 'string' },
      'include-gitignore': { default: false, type: 'boolean' },
    },
  });
  if (values.help) {
    print(VALIDATE_SKILLS_HELP);

    return 0;
  }
  if (values['include-gitignore']) {
    requireCommand('git', {
      reason: '--include-gitignore needs it to know which files to skip.',
      url: 'https://git-scm.com/downloads',
    });
  }

  // 2. Find the skills, without what the person wants to skip.
  const base = realpathSync(process.cwd());
  const isIgnored = createIgnore({
    ignore: values.ignore,
    includeGitignore: values['include-gitignore'],
  });
  const locations = positionals.length === 0 ? ['skills'] : positionals;
  const skills = findSkills(locations, isIgnored);

  // 3. Check each skill, and print its problems together.
  let invalid = 0;
  for (const skill of skills) {
    const problems = validateSkill(skill, isIgnored);
    if (problems.length === 0) continue;
    invalid += 1;
    const lines = problems.map(({ message, rule }) => `  ${rule}: ${message}`);
    printError([toRelative(base, skill), ...lines].join('\n'));
  }

  // 4. Say how it went.
  if (invalid > 0) {
    printError(
      `\n${invalid} of ${skills.length} skills are not valid. Fix the problems above: each one starts with the rule that it breaks.`,
    );

    return 1;
  }
  if (skills.length === 0) {
    printWarning(`Warning: no ${SKILL_FILE} found.`);
  } else {
    printSuccess(`Every skill is valid (${skills.length}).`);
  }

  return 0;
}
