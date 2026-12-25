/**
 * @file Reads the index of the standards.
 */

import type { Page } from './page.js';

/**
 * Reads the tables of the index.
 *
 * @param page - `standards/README.md`, already read.
 * @returns The summary of each standard, by the name of its file.
 */
export function readIndex(
  page: Page,
): Map<string, { line: number; summary: string }> {
  return new Map(
    page.lines.flatMap((line, index) => {
      const { file, summary } =
        /^\| *\[[^\]]+\]\((?<file>[^)#/]+\.md)\) *\| *(?<summary>.*?) *\|$/u.exec(
          line,
        )?.groups ?? {};
      return file === undefined || summary === undefined
        ? []
        : [[file, { line: index + 1, summary }] as const];
    }),
  );
}
