/**
 * @file Looks for a rule in a standard.
 */

import type { Page } from './page.js';

/**
 * Says whether a standard has a rule.
 *
 * @param standard - The page of the standard.
 * @param rule - The name of the rule, without backticks.
 * @returns Whether a heading has that name.
 */
export function hasRule(standard: Page, rule: string): boolean {
  return standard.headings.some(({ text }) => text === `\`${rule}\``);
}
