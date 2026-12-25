/**
 * @file The check of the parts of a standard.
 */

import type { Page } from '../page/page.js';
import type { Problem } from '../problem.js';

/**
 * Checks the parts of a standard, and their order.
 *
 * @param page - The standard.
 * @returns The problems.
 */
export function checkSections(page: Page): Problem[] {
  const { file, headings, lines } = page;

  // 1. One title, at the top.
  const [title] = headings;
  if (
    title?.level !== 1 ||
    headings.filter(({ level }) => level === 1).length > 1
  ) {
    return [
      {
        file,
        line: title?.line ?? 1,
        message: 'Start with one title, such as "# Scripts".',
      },
    ];
  }

  // 2. The right sections, in the right order.
  const sections = headings.filter(({ level }) => level === 2);
  const names = sections.map(({ text }) => text).join(', ');
  if (names !== 'Rules' && names !== 'Rules, Exceptions') {
    return [
      {
        file,
        line: sections[0]?.line ?? title.line,
        message: `The sections must be "Rules", and then "Exceptions" if there are any, not "${names}".`,
      },
    ];
  }

  // 3. Some text between the title and the first section.
  const introduction = lines.slice(title.line, (sections[0]?.line ?? 1) - 1);
  return introduction.some((line) => line.trim() !== '')
    ? []
    : [
        {
          file,
          line: title.line,
          message:
            'Write an introduction after the title: what we do, and why.',
        },
      ];
}
