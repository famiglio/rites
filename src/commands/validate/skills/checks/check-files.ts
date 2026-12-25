/**
 * @file The check of the files next to a skill.
 */

import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

import type { IsIgnored } from '../find/is-ignored.js';
import { listFiles } from '../find/list-files.js';
import { toRelative } from '../find/to-relative.js';
import type { Problem } from '../problem.js';
import { SKILL_FILE } from '../skill-file-name.js';
import { listLinks } from './list-links.js';

const SKILL_FOLDERS = new Set(['assets', 'references', 'scripts']);

/**
 * Checks the files next to a `SKILL.md`, and the links to its references.
 *
 * @param folder - The folder of the skill.
 * @param prose - The body, without its code blocks.
 * @param isIgnored - Says which paths to skip.
 * @returns The problems.
 */
export function checkFiles(
  folder: string,
  prose: string,
  isIgnored: IsIgnored,
): Problem[] {
  const problems: Problem[] = [];

  // Next to SKILL.md there are only the standard folders.
  const entries = readdirSync(folder, { withFileTypes: true });
  for (const entry of entries) {
    const isExpected = entry.isDirectory()
      ? SKILL_FOLDERS.has(entry.name)
      : entry.name.toLowerCase() === SKILL_FILE.toLowerCase();
    if (isExpected || isIgnored(path.join(folder, entry.name))) continue;
    problems.push({
      message: `"${entry.name}" must be in references/, assets/ or scripts/.`,
      rule: 'standard-folders',
    });
  }

  // An agent finds a reference only when SKILL.md links to it.
  const linked = listLinks(prose);
  const references = path.join(folder, 'references');
  const files = existsSync(references) ? listFiles(references, isIgnored) : [];
  for (const file of files) {
    const name = toRelative(folder, file);
    if (linked.has(name)) continue;
    problems.push({
      message: `${SKILL_FILE} must link directly to "${name}".`,
      rule: 'direct-references',
    });
  }
  return problems;
}
