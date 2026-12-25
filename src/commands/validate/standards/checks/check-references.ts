/**
 * @file The check of the links and of the names of rules in a document.
 */

import { existsSync } from 'node:fs';
import path from 'node:path';

import { hasRule } from '../page/has-rule.js';
import type { Page } from '../page/page.js';
import { toAnchor } from '../page/to-anchor.js';
import type { Problem } from '../problem.js';
import { FOLDER } from '../standards-paths.js';

/**
 * Checks the standards and the rules that a page names.
 *
 * @param page - A document of the project, or a file with settings.
 * @param standards - The pages of the standards folder, by path.
 * @returns The problems.
 */
export function checkReferences(
  page: Page,
  standards: ReadonlyMap<string, Page>,
): Problem[] {
  const { file, lines } = page;
  const hasAnchor = (target: string, anchor: string): boolean =>
    standards
      .get(target)
      ?.headings.some(({ text }) => toAnchor(text) === anchor) ?? false;

  return lines.flatMap((line, index) => {
    const messages: string[] = [];
    // The title after the target can be in "", '' or ().
    for (const { groups } of line.matchAll(
      /\]\((?<target>[^\s#)]*)(?:#(?<anchor>[^\s)]+))?(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/gu,
    )) {
      const anchor = groups?.['anchor'];
      const target = groups?.['target'] ?? '';
      const isUrl = /^(?:[a-z][\d+.a-z-]*:|\/\/)/iu.test(target);
      if (isUrl) continue;
      const linked =
        target === ''
          ? file
          : path.posix.join(path.posix.dirname(file), target);
      if (!linked.startsWith(`${FOLDER}/`) || !linked.endsWith('.md')) continue;
      if (!standards.has(linked)) {
        messages.push(`The link leads to ${linked}, which does not exist.`);
      } else if (anchor !== undefined && !hasAnchor(linked, anchor)) {
        messages.push(
          `The link leads to #${anchor}, which ${linked} does not have.`,
        );
      }
    }

    // A rule can also be named without a link, such as `scripts/check-first`.
    for (const { groups } of line.matchAll(
      /`(?<standard>[\da-z-]+)\/(?<rule>[\da-z-]+)`/gu,
    )) {
      const rule = groups?.['rule'] ?? '';
      const standard = groups?.['standard'] ?? '';
      const target = `${FOLDER}/${standard}.md`;
      // `skills/plan-work` can be the path of a folder, and not a rule.
      const isPath = existsSync(path.join(standard, rule));
      const page = standards.get(target);
      if (isPath || page === undefined || hasRule(page, rule)) continue;
      messages.push(`${target} has no rule with the name \`${rule}\`.`);
    }
    return messages.map((message) => ({ file, line: index + 1, message }));
  });
}
