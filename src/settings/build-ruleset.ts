/**
 * @file Builds the default branch ruleset, `.github/rulesets/protect-default-branch.json`,
 * from fixed rules (BP-1, BP-2, BP-3) and the required checks that the
 * workflows of the repository report on every pull request (BP-4, BP-5).
 * Reads the files of `.github/workflows/`.
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import { parse } from 'yaml';

import type { RulesetConfig, RulesetStatusCheck } from './ruleset-config.js';
import { parseRulesetConfig } from './ruleset-config.js';

/**
 * A workflow file: its path from the repository root, and its text.
 */
export interface WorkflowFile {
  /**
  The path from the repository root, such as `.github/workflows/test.yml`.
  */
  file: string;
  /**
  The YAML text of the file.
  */
  text: string;
}

/**
 * The ruleset, and what the builder left out of its required checks.
 */
export interface BuiltRuleset {
  /**
  The ruleset, checked with the schema of the ruleset file.
  */
  ruleset: RulesetConfig;
  /**
  One message for each workflow or job left out, with the reason.
  */
  warnings: string[];
}

/**
 * The folder of the workflows, from the repository root.
 */
export const WORKFLOWS_FOLDER = '.github/workflows';

/**
 * The ID of the GitHub Actions app, which reports the checks of the workflows.
 */
export const GITHUB_ACTIONS_APP_ID = 15_368;

/**
 * The largest workflow file that the builder reads, in bytes (IV-4).
 */
const MAX_WORKFLOW_BYTES = 1024 * 1024;

/**
 * The most workflow files that the builder reads (IV-4).
 */
const MAX_WORKFLOW_FILES = 200;

/**
 * The most checks that one matrix may expand into (IV-4).
 */
const MAX_MATRIX_COMBINATIONS = 256;

/**
 * The pull request activity types that run a workflow by default. A workflow
 * that lists `types` without all of them does not run on every pull request.
 */
const DEFAULT_PULL_REQUEST_TYPES = ['opened', 'synchronize', 'reopened'];

/**
 * A local reusable workflow, as a job's `uses` may name it.
 */
const LOCAL_WORKFLOW = /^\.\/\.github\/workflows\/([\w.-]+\.ya?ml)$/u;

/**
 * An expression that reads a matrix value, such as `${{ matrix.os }}`.
 */
const MATRIX_EXPRESSION = /\$\{\{\s*matrix\.([\w-]+)\s*\}\}/gu;

/**
 * The ruleset without its required checks.
 */
const FIXED_RULESET = {
  name: 'Protect the default branch',
  target: 'branch',
  enforcement: 'active',
  conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
  bypass_actors: [
    { actor_id: null, actor_type: 'OrganizationAdmin', bypass_mode: 'always' },
    // Repository role 5 is the admin role.
    { actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' },
  ],
} as const;

/**
 * Tells whether a value is a YAML mapping.
 *
 * @param value - The value to check.
 * @returns `true` for an object that is not an array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Tells whether a value is a string, a number or a boolean.
 *
 * @param value - The value to check.
 * @returns `true` for a scalar that GitHub prints in a check name.
 */
function isScalar(value: unknown): value is string | number | boolean {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

/**
 * Reads the jobs of the workflows and returns the checks they report on
 * every pull request, with a warning for each one left out.
 */
class CheckFinder {
  /**
   * The parsed workflows, by file path.
   */
  readonly #workflows = new Map<string, Record<string, unknown>>();

  /**
   * The messages about the workflows and jobs left out.
   */
  readonly warnings: string[] = [];

  /**
   * Parses every workflow.
   *
   * @param workflows - The workflow files.
   * @throws {Error} When a file is not YAML, or is not a mapping.
   */
  constructor(workflows: readonly WorkflowFile[]) {
    for (const { file, text } of workflows) {
      let value: unknown;

      try {
        value = parse(text);
      } catch (error: unknown) {
        throw new Error(`Workflow "${file}" is not valid YAML.`, {
          cause: error,
        });
      }

      if (!isRecord(value)) {
        throw new Error(`Workflow "${file}" must be a mapping.`);
      }

      this.#workflows.set(file, value);
    }
  }

  /**
   * Tells whether a workflow runs on every pull request, and warns when it
   * runs only on some.
   *
   * @param file - The path of the workflow.
   * @param on - Its `on` field.
   * @returns `true` when every pull request runs it.
   */
  #runsOnEveryPullRequest(file: string, on: unknown): boolean {
    if (on === 'pull_request') {
      return true;
    }

    if (Array.isArray(on)) {
      return on.includes('pull_request');
    }

    if (!isRecord(on) || !('pull_request' in on)) {
      return false;
    }

    const trigger = on['pull_request'];

    if (trigger === null || trigger === undefined) {
      return true;
    }

    if (!isRecord(trigger)) {
      throw new Error(
        `Workflow "${file}": "on.pull_request" must be a mapping.`,
      );
    }

    for (const filter of [
      'paths',
      'paths-ignore',
      'branches',
      'branches-ignore',
    ]) {
      if (Object.hasOwn(trigger, filter)) {
        this.warnings.push(
          `Left out ${file}: it runs only on the pull requests that match "${filter}" (BP-5).`,
        );

        return false;
      }
    }

    const types = trigger['types'];

    if (
      types !== undefined &&
      !(
        Array.isArray(types) &&
        DEFAULT_PULL_REQUEST_TYPES.every((type) => types.includes(type))
      )
    ) {
      this.warnings.push(
        `Left out ${file}: its "types" do not include ${DEFAULT_PULL_REQUEST_TYPES.join(', ')} (BP-5).`,
      );

      return false;
    }

    return true;
  }

  /**
   * Returns the checks of the jobs of a workflow.
   *
   * @param file - The path of the workflow.
   * @param workflow - The parsed workflow.
   * @param callers - The workflows that call this one, to stop a cycle.
   * @returns The check names of its jobs.
   */
  #jobChecks(
    file: string,
    workflow: Record<string, unknown>,
    callers: readonly string[],
  ): string[] {
    const jobs = workflow['jobs'];

    if (!isRecord(jobs)) {
      throw new Error(`Workflow "${file}": "jobs" must be a mapping.`);
    }

    return Object.entries(jobs).flatMap(([id, job]) => {
      if (!isRecord(job)) {
        throw new Error(`Workflow "${file}": "jobs.${id}" must be a mapping.`);
      }

      if (job['if'] !== undefined) {
        this.warnings.push(
          `Left out the job "${id}" of ${file}: its "if" can skip it (BP-5).`,
        );

        return [];
      }

      const names = this.#jobNames(file, id, job);

      if (typeof job['uses'] !== 'string') {
        return names;
      }

      const called = this.#calledWorkflow(file, id, job['uses'], callers);

      if (called === undefined) {
        return [];
      }

      const calledChecks = this.#jobChecks(called.file, called.workflow, [
        ...callers,
        file,
      ]);

      return names.flatMap((name) =>
        calledChecks.map((check) => `${name} / ${check}`),
      );
    });
  }

  /**
   * Finds the local workflow that a job calls.
   *
   * @param file - The path of the calling workflow.
   * @param id - The ID of the job.
   * @param uses - The `uses` field of the job.
   * @param callers - The workflows that call the calling workflow.
   * @returns The called workflow, or `undefined` with a warning when the
   * builder cannot read it.
   * @throws {Error} When the workflows call each other in a cycle.
   */
  #calledWorkflow(
    file: string,
    id: string,
    uses: string,
    callers: readonly string[],
  ): { file: string; workflow: Record<string, unknown> } | undefined {
    const match = LOCAL_WORKFLOW.exec(uses);
    const calledFile =
      match?.[1] === undefined ? undefined : `${WORKFLOWS_FOLDER}/${match[1]}`;
    const workflow =
      calledFile === undefined ? undefined : this.#workflows.get(calledFile);

    if (calledFile === undefined || workflow === undefined) {
      this.warnings.push(
        `Left out the job "${id}" of ${file}: it calls ${uses}, which is not a workflow of ${WORKFLOWS_FOLDER}. Add its checks by hand.`,
      );

      return undefined;
    }

    if (calledFile === file || callers.includes(calledFile)) {
      throw new Error(`Workflow "${file}" calls ${calledFile} in a cycle.`);
    }

    return { file: calledFile, workflow };
  }

  /**
   * Returns the check names of one job: its `name`, or its ID, with one name
   * for each combination of its matrix.
   *
   * @param file - The path of the workflow.
   * @param id - The key of the job under `jobs`, its name when it has none.
   * @param job - The fields of the job, such as `name` and `strategy`.
   * @returns The names, or none with a warning when the builder cannot tell
   * them.
   */
  #jobNames(file: string, id: string, job: Record<string, unknown>): string[] {
    const name = job['name'] ?? id;

    if (typeof name !== 'string') {
      throw new TypeError(
        `Workflow "${file}": "jobs.${id}.name" must be a string.`,
      );
    }

    const strategy = job['strategy'];
    const matrix = isRecord(strategy) ? strategy['matrix'] : undefined;
    const leaveOut = (reason: string): string[] => {
      this.warnings.push(
        `Left out the job "${id}" of ${file}: ${reason}. Add its checks by hand.`,
      );

      return [];
    };

    if (matrix === undefined) {
      return name.includes('${{')
        ? leaveOut('its name holds an expression')
        : [name];
    }

    const combinations = expandMatrix(matrix);

    if (typeof combinations === 'string') {
      return leaveOut(combinations);
    }

    if (name.replaceAll(MATRIX_EXPRESSION, '').includes('${{')) {
      return leaveOut(
        'its name holds an expression that is not a matrix value',
      );
    }

    const isUsesMatrix = name.match(MATRIX_EXPRESSION) !== null;

    return combinations.map((combination) =>
      isUsesMatrix
        ? name.replaceAll(MATRIX_EXPRESSION, (expression, key: string) =>
            Object.hasOwn(combination, key)
              ? String(combination[key])
              : expression,
          )
        : `${name} (${Object.values(combination).map(String).join(', ')})`,
    );
  }

  /**
   * Finds the checks of every workflow that runs on every pull request.
   *
   * @returns The check names, in the order of the files and their jobs.
   */
  checks(): string[] {
    const names: string[] = [];
    const workflows = [...this.#workflows].toSorted(([a], [b]) =>
      a.localeCompare(b),
    );

    for (const [file, workflow] of workflows) {
      if (this.#runsOnEveryPullRequest(file, workflow['on'])) {
        names.push(...this.#jobChecks(file, workflow, []));
      }
    }

    return [...new Set(names)];
  }
}

/**
 * Expands a matrix into its combinations, in the order GitHub runs them.
 *
 * @param matrix - The `strategy.matrix` field of a job.
 * @returns The combinations, or why the builder cannot expand the matrix.
 */
function expandMatrix(
  matrix: unknown,
): Array<Record<string, string | number | boolean>> | string {
  if (!isRecord(matrix)) {
    return 'its matrix is an expression';
  }

  if ('include' in matrix) {
    return 'its matrix has "include"';
  }

  const { exclude, ...axes } = matrix;
  let combinations: Array<Record<string, string | number | boolean>> = [{}];

  for (const [key, values] of Object.entries(axes)) {
    if (!Array.isArray(values) || !values.every(isScalar)) {
      return `its matrix value "${key}" is not a list of strings, numbers or booleans`;
    }

    combinations = combinations.flatMap((combination) =>
      values.map((value) => ({ ...combination, [key]: value })),
    );

    if (combinations.length > MAX_MATRIX_COMBINATIONS) {
      return `its matrix has more than ${MAX_MATRIX_COMBINATIONS} combinations`;
    }
  }

  if (exclude === undefined) {
    return combinations;
  }

  if (!Array.isArray(exclude) || !exclude.every(isRecord)) {
    return 'its matrix "exclude" is not a list of mappings';
  }

  return combinations.filter((combination) =>
    exclude.every((rule) =>
      Object.entries(rule).some(([key, value]) => combination[key] !== value),
    ),
  );
}

/**
 * Builds the default branch ruleset from the workflows of a repository.
 *
 * @param workflows - The workflow files, with their paths from the repository
 * root.
 * @returns The ruleset, and a warning for each workflow or job left out of
 * its required checks.
 * @throws {Error} When a workflow is not valid YAML, has a field of the wrong
 * type, or calls workflows in a cycle.
 */
export function buildRuleset(workflows: readonly WorkflowFile[]): BuiltRuleset {
  const finder = new CheckFinder(workflows);
  const checks: RulesetStatusCheck[] = finder.checks().map((context) => ({
    context,
    integration_id: GITHUB_ACTIONS_APP_ID,
  }));

  if (checks.length === 0) {
    finder.warnings.push(
      'No workflow runs on every pull request, so the ruleset requires no check.',
    );
  }

  const ruleset = {
    ...FIXED_RULESET,
    rules: [
      { type: 'deletion' },
      { type: 'non_fast_forward' },
      { type: 'creation' },
      { type: 'required_linear_history' },
      {
        type: 'pull_request',
        parameters: {
          allowed_merge_methods: ['squash'],
          dismiss_stale_reviews_on_push: false,
          require_code_owner_review: false,
          require_last_push_approval: false,
          required_approving_review_count: 0,
          required_review_thread_resolution: false,
        },
      },
      {
        type: 'required_status_checks',
        parameters: {
          do_not_enforce_on_create: false,
          strict_required_status_checks_policy: false,
          required_status_checks: checks,
        },
      },
    ],
  };

  return {
    // The same schema as the ruleset file, so the result always passes
    // `rites settings ruleset --apply`.
    ruleset: parseRulesetConfig(JSON.stringify(ruleset), 'the built ruleset'),
    warnings: finder.warnings,
  };
}

/**
 * Reads the workflow files of a repository.
 *
 * @param root - The repository root.
 * @returns The `.yml` and `.yaml` files of `.github/workflows/`, or none when
 * the folder does not exist.
 * @throws {Error} When the folder holds too many files, or a file is too
 * large.
 */
export async function readWorkflows(root: string): Promise<WorkflowFile[]> {
  const folder = path.join(root, WORKFLOWS_FOLDER);
  let entries: string[];

  try {
    entries = await readdir(folder);
  } catch (error: unknown) {
    // A repository without workflows has no checks to require.
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }

  const names = entries
    .filter((name) => /\.ya?ml$/u.test(name))
    .toSorted((a, b) => a.localeCompare(b));

  if (names.length > MAX_WORKFLOW_FILES) {
    throw new Error(
      `${WORKFLOWS_FOLDER} holds more than ${MAX_WORKFLOW_FILES} workflows.`,
    );
  }

  return Promise.all(
    names.map(async (name) => {
      const full = path.join(folder, name);
      const file = `${WORKFLOWS_FOLDER}/${name}`;

      const { size } = await stat(full);

      if (size > MAX_WORKFLOW_BYTES) {
        throw new Error(`Workflow "${file}" is larger than 1 MiB.`);
      }

      return { file, text: await readFile(full, 'utf8') };
    }),
  );
}
