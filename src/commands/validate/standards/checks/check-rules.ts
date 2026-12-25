/**
 * @file The check of all the rules of a standard.
 */

import type { Page } from '../page/page.js';
import type { Problem } from '../problem.js';
import { checkRuleText } from './check-rule-text.js';

/**
 * Checks the rules of a standard.
 *
 * @param page - The standard.
 * @returns The problems.
 */
export function checkRules(page: Page): Problem[] {
  const { file, headings, lines } = page;

  // Take only the headings of the section with the rules.
  const start = headings.find(
    ({ level, text }) => level === 2 && text === 'Rules',
  );
  if (start === undefined) return [];
  const end = headings.find(
    ({ level, line }) => level <= 2 && line > start.line,
  );
  const rules = headings.filter(
    ({ level, line }) =>
      level === 3 && line > start.line && line < (end?.line ?? Infinity),
  );
  if (rules.length === 0) {
    return [{ file, line: start.line, message: 'Write at least one rule.' }];
  }

  // Check the name of each rule, and the text until the next one.
  const seen = new Set<string>();
  return rules.flatMap(({ line, text }, position) => {
    const messages: string[] = [];
    if (!/^`[\da-z]+(?:-[\da-z]+){1,3}`$/u.test(text)) {
      messages.push(
        `The name ${text} must have two to four lowercase words with "-" between them, inside backticks, such as \`short-lines\`.`,
      );
    }
    if (seen.has(text)) messages.push(`The name ${text} is used twice.`);
    seen.add(text);
    const next = rules[position + 1]?.line ?? end?.line ?? lines.length + 1;
    messages.push(...checkRuleText(lines.slice(line, next - 1)));
    return messages.map((message) => ({
      file,
      line,
      message: `${text}: ${message}`,
    }));
  });
}
