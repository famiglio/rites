/**
 * @file Reads the summary of a standard.
 */

import { parseDocument } from 'yaml';

import type { Page } from './page.js';

/**
 * Reads the summary of a standard.
 *
 * @param page - The standard.
 * @returns The summary, or `undefined` when it is missing or not valid.
 */
export function readSummary(page: Page): string | undefined {
  const frontmatter = /^---\n(?<yaml>[\s\S]*?)\n---\n/u.exec(page.text)?.groups;
  const document = parseDocument(frontmatter?.['yaml'] ?? '');
  if (document.errors.length > 0) return undefined;
  // The type of the value stays unknown until the check below.
  const fields = document.toJS() as { summary?: unknown } | null;
  const summary = fields?.summary;
  return typeof summary === 'string' && summary.trim() !== ''
    ? summary.trim()
    : undefined;
}
