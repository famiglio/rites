/**
 * @file Tests of the ruleset file writer: the preview, the write, the order
 * of the checks of the current file, a broken current file, and the line
 * diff.
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  diffLines,
  RULESET_FILE,
  writeRulesetFile,
} from '../src/settings/write-ruleset.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const JOB = 'runs-on: ubuntu-latest\n    steps: []';

/**
 * Writes a workflow with one job for each check name.
 *
 * @param root - The repository root.
 * @param name - The file name, in `.github/workflows/`.
 * @param checks - The names of its jobs.
 */
async function addWorkflow(
  root: string,
  name: string,
  checks: readonly string[],
): Promise<void> {
  const jobs = checks
    .map((check, index) => `  job${index}:\n    name: ${check}\n    ${JOB}`)
    .join('\n');

  await writeFile(
    path.join(root, '.github/workflows', name),
    `on: pull_request\njobs:\n${jobs}\n`,
  );
}

/**
 * Runs the writer in a repository.
 *
 * @param root - The repository root.
 * @param isWrite - Whether to write the file.
 * @returns Whether the file was up to date, the output and the warnings.
 */
async function run(
  root: string,
  isWrite: boolean,
): Promise<{ isUpToDate: boolean; output: string; warnings: string[] }> {
  const lines: string[] = [];
  const warnings: string[] = [];
  const { isUpToDate } = await writeRulesetFile({
    root,
    write: isWrite,
    log: (message) => {
      lines.push(message);
    },
    warn: (message) => {
      warnings.push(message);
    },
  });

  return { isUpToDate, output: lines.join('\n'), warnings };
}

/**
 * Reads the required checks of the ruleset file of a repository.
 *
 * @param root - The repository root.
 * @returns The names of the checks, in the order of the file.
 */
async function writtenChecks(root: string): Promise<string[]> {
  const text = await readFile(path.join(root, RULESET_FILE), 'utf8');

  return Array.from(
    text.matchAll(/"context": "([^"]+)"/gu),
    (match) => match[1] ?? '',
  );
}

describe('writeRulesetFile', () => {
  let root = '';

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'rites-write-ruleset-'));
    await mkdir(path.join(root, '.github/workflows'), { recursive: true });
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('shows a new file, and writes nothing without write', async () => {
    await addWorkflow(root, 'test.yml', ['Tests']);

    const { isUpToDate, output } = await run(root, false);

    expect(isUpToDate).toBe(false);
    expect(output).toContain(`Would write ${RULESET_FILE}:`);
    expect(output).toContain('"context": "Tests"');
    await expect(readFile(path.join(root, RULESET_FILE))).rejects.toThrow(
      /ENOENT/u,
    );
  });

  it('writes the file, which is then up to date', async () => {
    await addWorkflow(root, 'test.yml', ['Tests']);

    const { output } = await run(root, true);

    expect(output).toContain(`Writing ${RULESET_FILE}:`);
    expect(await writtenChecks(root)).toEqual(['Tests']);
    expect(await run(root, false)).toEqual({
      isUpToDate: true,
      output: `${RULESET_FILE} is up to date.`,
      warnings: [],
    });
  });

  it('keeps the order of the current checks, and adds the new ones last', async () => {
    await addWorkflow(root, 'a.yml', ['Lint', 'Tests']);
    await run(root, true);
    await addWorkflow(root, 'a.yml', ['Build', 'Lint', 'Tests']);
    await addWorkflow(root, 'b.yml', ['Audit']);

    const file = path.join(root, RULESET_FILE);
    const current = await readFile(file, 'utf8');

    // Swap Lint and Tests in the current file.
    await writeFile(
      file,
      current
        .replace('"Lint"', '"swap"')
        .replace('"Tests"', '"Lint"')
        .replace('"swap"', '"Tests"'),
    );

    const { output } = await run(root, true);

    expect(output).toContain(`Changing ${RULESET_FILE}:`);
    expect(await writtenChecks(root)).toEqual([
      'Tests',
      'Lint',
      'Build',
      'Audit',
    ]);
  });

  it('shows only the lines that change', async () => {
    await addWorkflow(root, 'a.yml', ['Lint']);
    await run(root, true);
    await addWorkflow(root, 'a.yml', ['Lint', 'Tests']);

    const { output } = await run(root, false);
    const changed = output
      .split('\n')
      .filter((line) => /^[+-] /u.test(line))
      .map((line) => line.replace(/^([+-]) +/u, '$1 '));

    expect(changed).toEqual([
      '+ },',
      '+ {',
      '+ "context": "Tests",',
      '+ "integration_id": 15368',
    ]);
    expect(await writtenChecks(root)).toEqual(['Lint']);
  });

  it('replaces a current file that does not match the schema', async () => {
    await addWorkflow(root, 'test.yml', ['Tests']);
    await mkdir(path.dirname(path.join(root, RULESET_FILE)), {
      recursive: true,
    });
    await writeFile(path.join(root, RULESET_FILE), '{ "name": 1 }');

    const { warnings } = await run(root, true);

    expect(warnings).toEqual([
      expect.stringMatching(/It will be replaced\.$/u),
    ]);
    expect(await writtenChecks(root)).toEqual(['Tests']);
  });

  it('passes on the warnings of the builder', async () => {
    const { warnings } = await run(root, false);

    expect(warnings).toEqual([
      'No workflow runs on every pull request, so the ruleset requires no check.',
    ]);
  });

  it('finds the file of this repository up to date, formatted by its Prettier', async () => {
    const { isUpToDate } = await run(ROOT, false);

    expect(isUpToDate).toBe(true);
  });
});

describe('diffLines', () => {
  it('marks the removed and added lines', () => {
    expect(diffLines('a\nb\nc', 'a\nc\nd')).toEqual(['- b', '+ d']);
  });

  it('returns nothing for the same text', () => {
    expect(diffLines('a\nb', 'a\nb')).toEqual([]);
  });
});
