/**
 * @file Tests of the ruleset builder: the required checks it finds in the
 * workflows, the workflows and jobs it leaves out with a warning, and the
 * workflow files it reads.
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import type { WorkflowFile } from '../src/settings/build-ruleset.js';
import { buildRuleset, readWorkflows } from '../src/settings/build-ruleset.js';
import type { RulesetConfig } from '../src/settings/ruleset-config.js';
import { parseRulesetConfig } from '../src/settings/ruleset-config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Creates a workflow file in `.github/workflows/`.
 *
 * @param name - The file name.
 * @param text - The YAML text.
 * @returns The workflow file.
 */
function workflow(name: string, text: string): WorkflowFile {
  return { file: `.github/workflows/${name}`, text };
}

/**
 * Returns the required checks of a ruleset.
 *
 * @param ruleset - The ruleset to read.
 * @returns The names of its required checks.
 */
function checksOf(ruleset: RulesetConfig): string[] {
  const rule = ruleset.rules.find(
    (candidate) => candidate.type === 'required_status_checks',
  );

  return rule?.type === 'required_status_checks'
    ? rule.parameters.required_status_checks.map((check) => check.context)
    : [];
}

/**
 * Builds the ruleset of the given workflows.
 *
 * @param files - The workflow files.
 * @returns The check names and the warnings.
 */
function build(...files: WorkflowFile[]): {
  checks: string[];
  warnings: string[];
} {
  const { ruleset, warnings } = buildRuleset(files);

  return { checks: checksOf(ruleset), warnings };
}

/**
 * Sorts the required checks of a ruleset by name, to compare two rulesets
 * whatever the order of their checks.
 *
 * @param value - The ruleset to sort.
 * @returns A copy, with its checks sorted.
 */
function sortChecks(value: RulesetConfig): RulesetConfig {
  return structuredClone({
    ...value,
    rules: value.rules.map((rule) =>
      rule.type === 'required_status_checks'
        ? {
            ...rule,
            parameters: {
              ...rule.parameters,
              required_status_checks:
                rule.parameters.required_status_checks.toSorted((a, b) =>
                  a.context.localeCompare(b.context),
                ),
            },
          }
        : rule,
    ),
  });
}

const JOB = 'runs-on: ubuntu-latest\n    steps: []';

describe('buildRuleset', () => {
  it('rebuilds the ruleset of this repository', async () => {
    const file = '.github/rulesets/protect-default-branch.json';
    const current = parseRulesetConfig(
      await readFile(path.join(ROOT, file), 'utf8'),
      file,
    );
    const { ruleset, warnings } = buildRuleset(await readWorkflows(ROOT));

    expect(warnings).toEqual([]);
    expect(sortChecks(ruleset)).toEqual(sortChecks(current));
  });

  it('requires each job of a workflow that runs on pull requests', () => {
    expect(
      build(
        workflow(
          'b.yml',
          `on: [push, pull_request]\njobs:\n  lint:\n    name: Lint\n    ${JOB}\n  types:\n    ${JOB}`,
        ),
        workflow('a.yml', `on: pull_request\njobs:\n  test:\n    ${JOB}`),
      ),
    ).toEqual({ checks: ['test', 'Lint', 'types'], warnings: [] });
  });

  it('requires the checks with the GitHub Actions app', () => {
    const { ruleset } = buildRuleset([
      workflow('a.yml', `on: pull_request\njobs:\n  test:\n    ${JOB}`),
    ]);
    const rule = ruleset.rules.find(
      (candidate) => candidate.type === 'required_status_checks',
    );

    expect(
      rule?.type === 'required_status_checks' &&
        rule.parameters.required_status_checks,
    ).toEqual([{ context: 'test', integration_id: 15_368 }]);
  });

  it('leaves out the workflows that do not run on pull requests', () => {
    expect(
      build(
        workflow(
          'a.yml',
          `on:\n  push:\n    branches: [main]\n  workflow_dispatch:\njobs:\n  test:\n    ${JOB}`,
        ),
      ).checks,
    ).toEqual([]);
  });

  it.each(['paths', 'paths-ignore', 'branches', 'branches-ignore'])(
    'leaves out a workflow filtered by %s (BP-5)',
    (filter) => {
      const { checks, warnings } = build(
        workflow(
          'a.yml',
          `on:\n  pull_request:\n    ${filter}: [src/**]\njobs:\n  test:\n    ${JOB}`,
        ),
      );

      expect(checks).toEqual([]);
      expect(warnings[0]).toBe(
        `Left out .github/workflows/a.yml: it runs only on the pull requests that match "${filter}" (BP-5).`,
      );
    },
  );

  it('keeps a workflow whose types include the default ones', () => {
    expect(
      build(
        workflow(
          'a.yml',
          `on:\n  pull_request:\n    types: [opened, edited, reopened, synchronize]\njobs:\n  title:\n    ${JOB}`,
        ),
      ).checks,
    ).toEqual(['title']);
  });

  it('leaves out a workflow whose types miss a default one', () => {
    const { checks, warnings } = build(
      workflow(
        'a.yml',
        `on:\n  pull_request:\n    types: [opened]\njobs:\n  title:\n    ${JOB}`,
      ),
    );

    expect(checks).toEqual([]);
    expect(warnings[0]).toContain('its "types" do not include');
  });

  it('leaves out a job with an if (BP-5)', () => {
    const { checks, warnings } = build(
      workflow(
        'a.yml',
        `on: pull_request\njobs:\n  test:\n    ${JOB}\n  deploy:\n    if: github.ref == 'refs/heads/main'\n    ${JOB}`,
      ),
    );

    expect(checks).toEqual(['test']);
    expect(warnings).toEqual([
      'Left out the job "deploy" of .github/workflows/a.yml: its "if" can skip it (BP-5).',
    ]);
  });

  it('adds the values of a matrix to the name', () => {
    expect(
      build(
        workflow(
          'a.yml',
          `on: pull_request\njobs:\n  test:\n    name: Tests\n    strategy:\n      matrix:\n        os: [ubuntu, windows]\n        node: [22, 24]\n        exclude:\n          - os: windows\n            node: 22\n    ${JOB}`,
        ),
      ).checks,
    ).toEqual([
      'Tests (ubuntu, 22)',
      'Tests (ubuntu, 24)',
      'Tests (windows, 24)',
    ]);
  });

  it('puts the matrix values in a name that reads them', () => {
    expect(
      build(
        workflow(
          'a.yml',
          `on: pull_request\njobs:\n  test:\n    name: Tests on \${{ matrix.os }}\n    strategy:\n      matrix:\n        os: [ubuntu, macos]\n    ${JOB}`,
        ),
      ).checks,
    ).toEqual(['Tests on ubuntu', 'Tests on macos']);
  });

  it.each([
    [
      'an include',
      'matrix:\n        include:\n          - os: ubuntu',
      'its matrix has "include"',
    ],
    [
      'an expression',
      'matrix: ${{ fromJSON(needs.setup.outputs.matrix) }}',
      'its matrix is an expression',
    ],
    [
      'a list of mappings',
      'matrix:\n        os: [{ name: ubuntu }]',
      'its matrix value "os" is not a list',
    ],
  ])('leaves out a matrix with %s', (_, matrix, reason) => {
    const { checks, warnings } = build(
      workflow(
        'a.yml',
        `on: pull_request\njobs:\n  test:\n    strategy:\n      ${matrix}\n    ${JOB}`,
      ),
    );

    expect(checks).toEqual([]);
    expect(warnings[0]).toContain(reason);
  });

  it('leaves out a job whose name holds another expression', () => {
    const { checks, warnings } = build(
      workflow(
        'a.yml',
        `on: pull_request\njobs:\n  test:\n    name: Tests \${{ github.ref }}\n    ${JOB}`,
      ),
    );

    expect(checks).toEqual([]);
    expect(warnings[0]).toContain('its name holds an expression');
  });

  it('names the jobs of a local reusable workflow after the caller', () => {
    expect(
      build(
        workflow(
          'ci.yml',
          'on: pull_request\njobs:\n  checks:\n    name: Checks\n    uses: ./.github/workflows/reusable.yml',
        ),
        workflow(
          'reusable.yml',
          `on: workflow_call\njobs:\n  lint:\n    name: Lint\n    ${JOB}\n  test:\n    ${JOB}`,
        ),
      ).checks,
    ).toEqual(['Checks / Lint', 'Checks / test']);
  });

  it('leaves out a job that calls a workflow of another repository', () => {
    const { checks, warnings } = build(
      workflow(
        'ci.yml',
        'on: pull_request\njobs:\n  checks:\n    uses: famiglio/shared/.github/workflows/ci.yml@v1',
      ),
    );

    expect(checks).toEqual([]);
    expect(warnings[0]).toContain(
      'it calls famiglio/shared/.github/workflows/ci.yml@v1',
    );
  });

  it('stops when workflows call each other in a cycle', () => {
    expect(() =>
      build(
        workflow(
          'a.yml',
          'on: [pull_request, workflow_call]\njobs:\n  b:\n    uses: ./.github/workflows/b.yml',
        ),
        workflow(
          'b.yml',
          'on: workflow_call\njobs:\n  a:\n    uses: ./.github/workflows/a.yml',
        ),
      ),
    ).toThrow('calls .github/workflows/a.yml in a cycle');
  });

  it('requires a check once when two workflows report it', () => {
    expect(
      build(
        workflow('a.yml', `on: pull_request\njobs:\n  test:\n    ${JOB}`),
        workflow('b.yml', `on: pull_request\njobs:\n  test:\n    ${JOB}`),
      ).checks,
    ).toEqual(['test']);
  });

  it('warns when no workflow runs on pull requests', () => {
    expect(build().warnings).toEqual([
      'No workflow runs on every pull request, so the ruleset requires no check.',
    ]);
  });

  it('names the workflow that is not valid YAML', () => {
    expect(() => build(workflow('a.yml', 'on: [pull_request'))).toThrow(
      'Workflow ".github/workflows/a.yml" is not valid YAML.',
    );
  });

  it('names a field of the wrong type', () => {
    expect(() =>
      build(workflow('a.yml', 'on: pull_request\njobs: []')),
    ).toThrow('Workflow ".github/workflows/a.yml": "jobs" must be a mapping.');
  });
});

describe('readWorkflows', () => {
  let root: string | undefined;

  afterEach(async () => {
    if (root === undefined) {
      return;
    }

    await rm(root, { recursive: true, force: true });
    root = undefined;
  });

  it('returns no workflow when the folder does not exist', async () => {
    root = await mkdtemp(path.join(tmpdir(), 'rites-build-ruleset-'));

    await expect(readWorkflows(root)).resolves.toEqual([]);
  });

  it('reads the YAML files, sorted by name', async () => {
    root = await mkdtemp(path.join(tmpdir(), 'rites-build-ruleset-'));
    const folder = path.join(root, '.github/workflows');

    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, 'b.yaml'), 'b');
    await writeFile(path.join(folder, 'a.yml'), 'a');
    await writeFile(path.join(folder, 'notes.md'), 'c');

    await expect(readWorkflows(root)).resolves.toEqual([
      { file: '.github/workflows/a.yml', text: 'a' },
      { file: '.github/workflows/b.yaml', text: 'b' },
    ]);
  });

  it('refuses a workflow larger than 1 MiB', async () => {
    root = await mkdtemp(path.join(tmpdir(), 'rites-build-ruleset-'));
    const folder = path.join(root, '.github/workflows');

    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, 'big.yml'), 'x'.repeat(1024 * 1024 + 1));

    await expect(readWorkflows(root)).rejects.toThrow(
      'Workflow ".github/workflows/big.yml" is larger than 1 MiB.',
    );
  });
});
