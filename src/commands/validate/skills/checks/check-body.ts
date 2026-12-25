/**
 * @file The check of the text of a skill.
 */

import type { Problem } from '../problem.js';
import type { SkillFile } from '../skill-file.js';

const MAX_LINES = 500;

/**
 * Checks the title, the steps and the length of a `SKILL.md`.
 *
 * @param skill - The parts of the file.
 * @param prose - The body, without its code blocks.
 * @returns The problems.
 */
export function checkBody(skill: SkillFile, prose: string): Problem[] {
  const problems: Problem[] = [];
  if (!/^\s*# \S/u.test(prose)) {
    problems.push({
      message: 'The text must start with a title, such as "# Review code".',
      rule: 'numbered-steps',
    });
  }
  if (!/^ {0,3}1[).] +\S/mu.test(prose)) {
    problems.push({
      message: 'The text must have the task as numbered steps.',
      rule: 'numbered-steps',
    });
  }
  if (skill.lines >= MAX_LINES) {
    problems.push({
      message: `The file has ${skill.lines} lines. It must have fewer than ${MAX_LINES}: move the details to references/.`,
      rule: 'short-skill-file',
    });
  }
  return problems;
}
