/**
 * @file The check of the description of a skill.
 */

import type { Problem } from '../problem.js';

const MAX_DESCRIPTION = 1024;

/**
 * Checks the `description` field.
 *
 * @param description - The value of the field.
 * @returns The problems.
 */
export function checkDescription(description: unknown): Problem[] {
  const rule = 'clear-description';
  if (typeof description !== 'string' || description.trim() === '') {
    return [{ message: '"description" must be a text, and not empty.', rule }];
  }

  // Collect every problem, so that the person can fix them together.
  const problems: Problem[] = [];
  const { length } = [...description];
  const [firstWord = ''] = description.trim().split(/\s/u, 1);
  if (length > MAX_DESCRIPTION) {
    problems.push({
      message: `"description" has ${length} characters. The limit is ${MAX_DESCRIPTION}.`,
      rule,
    });
  }
  if (!/\S\s+Use when\b/u.test(description)) {
    problems.push({
      message:
        '"description" must say what the skill does, then when to use it, starting with "Use when".',
      rule,
    });
  }
  if (!/(?:s|ly)$/u.test(firstWord)) {
    problems.push({
      message: `"description" must be in the third person, such as "Reviews a pull request". It starts with "${firstWord}".`,
      rule,
    });
  }
  if (/<\/?[a-z][^>]*>/iu.test(description)) {
    problems.push({
      message: '"description" must not contain XML tags.',
      rule,
    });
  }
  return problems;
}
