/**
 * @file Runs every check on one skill.
 */

import path from 'node:path';

import { readInsideCwd } from '../../../lib/safe-path/read-inside-cwd.js';
import { resolveInsideCwd } from '../../../lib/safe-path/resolve-inside-cwd.js';
import { checkBody } from './checks/check-body.js';
import { checkDescription } from './checks/check-description.js';
import { checkFiles } from './checks/check-files.js';
import { checkName } from './checks/check-name.js';
import { checkOtherFields } from './checks/check-other-fields.js';
import type { IsIgnored } from './find/is-ignored.js';
import { parseSkill } from './parse-skill.js';
import type { Problem } from './problem.js';
import { SKILL_FILE } from './skill-file-name.js';

/**
 * Validates one skill inside the current folder.
 *
 * @param file - The path of its `SKILL.md`, inside the current folder.
 * @param isIgnored - Says which paths to skip.
 * @returns The problems. Empty when the skill is valid.
 */
export function validateSkill(
  file: string,
  isIgnored: IsIgnored = () => false,
): Problem[] {
  // On some systems, `skill.md` opens the same file: check its real name.
  const resolved = resolveInsideCwd(file);
  const folder = path.dirname(resolved);
  const problems: Problem[] = [];
  if (path.basename(resolved) !== SKILL_FILE) {
    problems.push({
      message: `The file must be named exactly ${SKILL_FILE}.`,
      rule: 'standard-folders',
    });
  }

  // A file that nobody can read has no other problems to look for.
  const skill = parseSkill(readInsideCwd(resolved));
  if ('rule' in skill) return [...problems, skill];

  // The code blocks are examples, and can contain anything.
  const prose = skill.body.replaceAll(
    /^ {0,3}(?<fence>`{3,}|~{3,}).*?^ {0,3}\k<fence>[`~]*[\t ]*$/gmsu,
    '',
  );
  return [
    ...problems,
    ...checkName(skill.fields['name'], folder),
    ...checkDescription(skill.fields['description']),
    ...checkOtherFields(skill.fields),
    ...checkBody(skill, prose),
    ...checkFiles(folder, prose, isIgnored),
  ];
}
