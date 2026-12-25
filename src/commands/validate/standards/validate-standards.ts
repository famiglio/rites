/**
 * @file Runs every check on the standards, and on what refers to them.
 */

import { existsSync, globSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { checkExceptions } from './checks/check-exceptions.js';
import { checkReferences } from './checks/check-references.js';
import { checkRules } from './checks/check-rules.js';
import { checkSections } from './checks/check-sections.js';
import { checkSummary } from './checks/check-summary.js';
import { readIndex } from './page/read-index.js';
import { readPage } from './page/read-page.js';
import type { Problem } from './problem.js';
import { FOLDER, INDEX } from './standards-paths.js';

/**
 * Validates the standards in the current folder, and what refers to them.
 *
 * @returns How many standards there are, and the problems, sorted by file.
 */
export function validateStandards(): {
  count: number;
  problems: Problem[];
} {
  if (!existsSync(INDEX)) {
    throw new Error(`${INDEX} does not exist in the current folder.`);
  }

  // 1. Read every page once: the checks need them all.
  const folder = readdirSync(FOLDER)
    .filter((name) => name.endsWith('.md'))
    .map((name) => readPage(`${FOLDER}/${name}`));
  const pages = new Map(folder.map((page) => [page.file, page] as const));
  const index = readIndex(readPage(INDEX));
  const standards = folder.filter(({ file }) => file !== INDEX);

  // 2. Check the format of each standard.
  const problems = standards.flatMap((page) => [
    ...checkSummary(page, index),
    ...checkSections(page),
    ...checkRules(page),
    ...checkExceptions(page),
  ]);
  // 3. Check what the documents say about the standards.
  // The changelog is history: it can name a rule that is gone.
  const documents = globSync(
    ['**/*.md', '.coderabbit.yaml', '.github/**/*.{md,yaml,yml}'],
    {
      exclude: ['**/node_modules', '.changeset', 'CHANGELOG.md'],
    },
  ).map((file) => file.replaceAll(path.sep, '/'));
  for (const file of documents) {
    const page = pages.get(file) ?? readPage(file);
    problems.push(...checkReferences(page, pages));
  }
  return {
    count: standards.length,
    problems: problems.toSorted(
      (a, b) => a.file.localeCompare(b.file, 'en') || a.line - b.line,
    ),
  };
}
