/**
 * @file Tells a skill from the other files.
 */

import path from 'node:path';

import { readInsideCwd } from '../../../../lib/safe-path/read-inside-cwd.js';
import { parseSkill } from '../parse-skill.js';
import { SKILL_FILE } from '../skill-file-name.js';

/**
 * Says whether a file is a skill. A file such as `skill.md` is one only when
 * its frontmatter has a name: it can also be a page about skills.
 *
 * @param file - The path of the file, inside the current folder.
 * @returns Whether to validate it.
 */
export function isSkillFile(file: string): boolean {
  const name = path.basename(file);
  if (name === SKILL_FILE) return true;
  if (name.toLowerCase() !== SKILL_FILE.toLowerCase()) return false;
  const skill = parseSkill(readInsideCwd(file));
  return 'fields' in skill && 'name' in skill.fields;
}
