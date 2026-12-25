/**
 * @file The check of the exceptions of a standard.
 */

import { hasRule } from '../page/has-rule.js';
import type { Page } from '../page/page.js';
import type { Problem } from '../problem.js';

/**
 * Checks the rules that the exceptions of a standard name. There, a rule of
 * the same standard has only its name, without the standard.
 *
 * @param page - The standard.
 * @returns The problems.
 */
export function checkExceptions(page: Page): Problem[] {
  const { file, headings, lines } = page;
  const start = headings.find(
    ({ level, text }) => level === 2 && text === 'Exceptions',
  );
  if (start === undefined) return [];
  return lines.slice(start.line).flatMap((line, index) =>
    Array.from(
      line.matchAll(/`(?<rule>[\da-z]+(?:-[\da-z]+){1,3})`/gu),
      ({ groups }) => groups?.['rule'] ?? '',
    )
      .filter((rule) => !hasRule(page, rule))
      .map((rule) => ({
        file,
        line: start.line + index + 1,
        message: `The standard has no rule with the name \`${rule}\`.`,
      })),
  );
}
