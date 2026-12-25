/**
 * @file The check of the summary of a standard.
 */

import path from 'node:path';

import type { Page } from '../page/page.js';
import { readIndex } from '../page/read-index.js';
import { readSummary } from '../page/read-summary.js';
import type { Problem } from '../problem.js';
import { INDEX } from '../standards-paths.js';

/**
 * Checks the summary of a standard, and its row in the index.
 *
 * @param page - The standard.
 * @param index - The rows of the index.
 * @returns The problems.
 */
export function checkSummary(
  page: Page,
  index: ReturnType<typeof readIndex>,
): Problem[] {
  const { file } = page;
  const summary = readSummary(page);
  if (summary === undefined) {
    return [
      {
        file,
        line: 1,
        message:
          'Start the file with a frontmatter that has a "summary" of one sentence.',
      },
    ];
  }

  // The index repeats the summary, and the two must agree.
  const row = index.get(path.posix.basename(file));
  if (row === undefined) {
    return [
      {
        file,
        line: 1,
        message: `Add the standard to one of the tables of ${INDEX}.`,
      },
    ];
  }
  return row.summary === summary
    ? []
    : [
        {
          file: INDEX,
          line: row.line,
          message: `The summary must be the same as in ${file}: "${summary}"`,
        },
      ];
}
