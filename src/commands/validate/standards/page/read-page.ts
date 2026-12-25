/**
 * @file Reads a Markdown file, and finds its headings.
 */

import { readInsideCwd } from '../../../../lib/safe-path/read-inside-cwd.js';
import type { Heading, Page } from './page.js';

/**
 * Reads a Markdown file inside the current folder.
 *
 * @param file - The path of the file, relative to the current folder.
 * @returns The page, without its code blocks.
 */
export function readPage(file: string): Page {
  const text = readInsideCwd(file).replaceAll('\r\n', '\n');

  // Empty the code blocks, but keep their lines, so that the numbers are right.
  const lines = text
    .replaceAll(
      /^ *(?<fence>`{3,}|~{3,}).*\n(?:.*\n)*? *\k<fence>[`~]*[\t ]*$/gmu,
      (block) => block.replaceAll(/[^\n]/gu, ''),
    )
    .split('\n');

  // Find the headings, which every check uses.
  const headings: Heading[] = [];
  for (const [index, line] of lines.entries()) {
    const groups = /^(?<marks>#+) +(?<title>.+)$/u.exec(line)?.groups;
    if (groups === undefined) continue;
    const { marks = '', title = '' } = groups;
    headings.push({ level: marks.length, line: index + 1, text: title.trim() });
  }
  return { file, headings, lines, text };
}
