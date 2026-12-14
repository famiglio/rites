/**
 * @file Applies the GitHub settings that a repository does not hold in its
 * files: the merge options, private vulnerability reporting, Dependabot
 * alerts, secret scanning with push protection and the CodeQL default setup
 * on a public repository, the labels, and the ruleset that protects the
 * default branch. Without `apply`, it only shows the changes (BP-8). Calls the
 * GitHub API through `gh`, and reads the Git checkout through `git`.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { Runner } from '../run-program.js';
import { parseRulesetConfig } from './ruleset-config.js';

/**
 * The fields of a ruleset, as the GitHub API returns it, that the command
 * reads.
 */
export interface Ruleset {
  /**
  The number that GitHub gives the ruleset, used in its API path.
  */
  id: number;
  /**
  The display name, which matches the name in the ruleset file.
  */
  name: string;
  /**
  Where the ruleset is defined, such as `Repository`.
  */
  source_type?: string;
  /**
  The kind of ref it targets.
  */
  target?: string;
  /**
  The refs it targets.
  */
  conditions?: { ref_name?: { include?: string[]; exclude?: string[] } };
}

/**
 * A label of the repository.
 */
export interface Label {
  /**
  The text shown on issues and pull requests.
  */
  name: string;
  /**
  Its color, as six hexadecimal digits.
  */
  color: string;
  /**
  What it marks.
  */
  description: string;
}

/**
 * What {@link applyRepositorySettings} needs.
 */
export interface RepositorySettingsOptions {
  /**
  Whether to change the repository; otherwise it only shows the changes.
  */
  apply: boolean;
  /**
  Runs the GitHub CLI.
  */
  gh: Runner;
  /**
  Runs Git in the checkout.
  */
  git: Runner;
  /**
  The folder of the checkout.
  */
  cwd: string;
  /**
  The ruleset file, relative to `cwd`.
  */
  rulesetFile?: string;
  /**
  Prints a step.
  */
  log: (message: string) => void;
  /**
  Prints a success, such as the applied rules. Defaults to `log`.
  */
  success?: (message: string) => void;
  /**
  Prints a warning.
  */
  warn: (message: string) => void;
}

/**
 * The ruleset file, relative to the root of the repository.
 */
export const RULESET_FILE: string = path.join(
  '.github',
  'rulesets',
  'protect-default-branch.json',
);

/**
 * The labels that Renovate (`dependencies`) and the issue workflow (`blocked`,
 * IW-2) use.
 */
export const LABELS: readonly Label[] = [
  {
    name: 'dependencies',
    color: '0366d6',
    description: 'Updates a dependency',
  },
  {
    name: 'blocked',
    color: 'b60205',
    description: 'Waits for a decision or another change',
  },
];

/**
 * Squash merges only (BP-3), titled with the pull request title, which
 * Commitlint checks (CM-9). The commit body lists the commit messages, because
 * a pull request description can have lines longer than CM-5 allows.
 */
export const MERGE_OPTIONS = {
  allow_squash_merge: true,
  allow_merge_commit: false,
  allow_rebase_merge: false,
  allow_auto_merge: true,
  delete_branch_on_merge: true,
  squash_merge_commit_title: 'PR_TITLE',
  squash_merge_commit_message: 'COMMIT_MESSAGES',
} as const;

/**
 * Secret scanning, and push protection, which blocks a push that holds a
 * secret (SC-1). Free on a public repository.
 */
export const SECURITY_AND_ANALYSIS = {
  security_and_analysis: {
    secret_scanning: { status: 'enabled' },
    secret_scanning_push_protection: { status: 'enabled' },
  },
} as const;

/**
 * The CodeQL default setup, which scans every language that GitHub finds in
 * the repository. Free on a public repository.
 */
export const CODE_SCANNING_DEFAULT_SETUP = {
  state: 'configured',
  query_suite: 'default',
} as const;

/**
 * The size of a page of rulesets.
 */
const PAGE_SIZE = 100;

/**
 * The ref patterns that match every branch, including GitHub's `~ALL`.
 */
const WILDCARD_REFS: ReadonlySet<string> = new Set([
  '~ALL',
  'refs/heads/*',
  'refs/heads/**',
]);

/**
 * Tells whether a value is a JSON object.
 *
 * @param value - The value to check.
 * @returns `true` for an object that is not an array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads an array of strings, or `undefined` when it is missing or malformed.
 *
 * @param value - The value to read.
 * @returns The array, when every item is a string.
 */
function readStrings(value: unknown): string[] | undefined {
  return Array.isArray(value) &&
    value.every((item): item is string => typeof item === 'string')
    ? value
    : undefined;
}

/**
 * Reads a ruleset from an answer of the GitHub API.
 *
 * @param value - The parsed answer.
 * @returns The fields of the ruleset that the command reads.
 * @throws {Error} When the answer has no numeric `id` or string `name`.
 */
function readRuleset(value: unknown): Ruleset {
  if (
    !isRecord(value) ||
    typeof value['id'] !== 'number' ||
    typeof value['name'] !== 'string'
  ) {
    throw new Error('GitHub returned a ruleset without an id or a name.');
  }

  const refName = isRecord(value['conditions'])
    ? value['conditions']['ref_name']
    : undefined;
  const include = isRecord(refName) ? readStrings(refName['include']) : [];
  const exclude = isRecord(refName) ? readStrings(refName['exclude']) : [];

  return {
    id: value['id'],
    name: value['name'],
    ...(typeof value['source_type'] === 'string' && {
      source_type: value['source_type'],
    }),
    ...(typeof value['target'] === 'string' && { target: value['target'] }),
    conditions: {
      ref_name: {
        ...(include !== undefined && { include }),
        ...(exclude !== undefined && { exclude }),
      },
    },
  };
}

/**
 * Parses the JSON that `gh` printed.
 *
 * @param text - The output of `gh`.
 * @param what - What the output holds, for the error message.
 * @returns The parsed value.
 * @throws {Error} When the output is not JSON.
 */
function parseJson(text: string, what: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error: unknown) {
    throw new Error(`GitHub returned ${what} that is not JSON.`, {
      cause: error,
    });
  }
}

/**
 * Finds the ruleset to update: the one with the name of the ruleset file, or
 * the one that targets the default branch, so that the repository keeps one
 * ruleset (BP-1).
 *
 * @param gh - Runs the GitHub CLI.
 * @param repo - The repository, as `owner/name`.
 * @param name - The name in the ruleset file.
 * @param branch - The default branch.
 * @param warn - Prints a warning.
 * @returns The ruleset, or `undefined` when there is none.
 * @throws {Error} When more than one ruleset matches, or the one that matches
 * also targets other branches.
 */
export function findRuleset(
  gh: Runner,
  repo: string,
  name: string,
  branch: string,
  warn: (message: string) => void,
): Ruleset | undefined {
  const defaultBranchRefs = new Set([
    '~DEFAULT_BRANCH',
    `refs/heads/${branch}`,
  ]);
  const rulesets: Ruleset[] = [];

  for (let page = 1; ; page += 1) {
    const answer = parseJson(
      gh([
        'api',
        `repos/${repo}/rulesets?includes_parents=false&per_page=${PAGE_SIZE}&page=${page}`,
      ]),
      'a list of rulesets',
    );

    if (!Array.isArray(answer)) {
      throw new TypeError(
        'GitHub returned a list of rulesets that is not a list.',
      );
    }

    for (const item of answer) {
      const summary = readRuleset(item);

      if (summary.source_type !== 'Repository') {
        continue;
      }

      // The list leaves out the conditions, so read each ruleset in full.
      const details = gh(['api', `repos/${repo}/rulesets/${summary.id}`]);

      rulesets.push(readRuleset(parseJson(details, 'a ruleset')));
    }

    if (answer.length < PAGE_SIZE) {
      break;
    }
  }

  const isDefaultOrWildcard = (ref: string): boolean =>
    defaultBranchRefs.has(ref) || WILDCARD_REFS.has(ref);
  const matches = rulesets.filter(
    (ruleset) =>
      ruleset.name.toLowerCase() === name.toLowerCase() ||
      (ruleset.target === 'branch' &&
        (ruleset.conditions?.ref_name?.include ?? []).some((ref) =>
          isDefaultOrWildcard(ref),
        )),
  );
  const [match, ...others] = matches;

  if (match === undefined) {
    return undefined;
  }

  if (others.length > 0) {
    const list = matches
      .map((ruleset) => `${ruleset.id} ("${ruleset.name}")`)
      .join(', ');

    throw new Error(
      `Found more than one matching ruleset on ${repo}: ${list}. Merge or remove the duplicates on GitHub first.`,
    );
  }

  const include = match.conditions?.ref_name?.include ?? [];
  const exclude = match.conditions?.ref_name?.exclude ?? [];
  const hasWildcard = include.some((ref) => WILDCARD_REFS.has(ref));
  const targetsOnlyDefaultBranch =
    match.target === 'branch' &&
    include.length > 0 &&
    include.every((ref) => isDefaultOrWildcard(ref)) &&
    exclude.length === 0;

  if (!targetsOnlyDefaultBranch && !hasWildcard) {
    throw new Error(
      `Refusing to overwrite the ruleset ${match.id} ("${match.name}"): it targets more than ${branch} (target: ${match.target ?? 'unknown'}, include: ${include.join(', ') || 'none'}, exclude: ${exclude.join(', ') || 'none'}).`,
    );
  }

  if (hasWildcard) {
    warn(
      `The ruleset ${match.id} ("${match.name}") targets every branch. It will target only ${branch}.`,
    );
  }

  return match;
}

/**
 * Compares the checkout with the default branch on GitHub.
 *
 * @param gh - Runs the GitHub CLI.
 * @param git - Runs Git in the checkout.
 * @param repo - The repository, as `owner/name`.
 * @param branch - The default branch.
 * @param rulesetFile - The ruleset file, relative to the checkout.
 * @returns The commit of the checkout, and one sentence for each problem
 * that stops a real run.
 */
export function inspectCheckout(
  gh: Runner,
  git: Runner,
  repo: string,
  branch: string,
  rulesetFile: string,
): { commit: string; problems: string[] } {
  const problems: string[] = [];
  const current = git(['branch', '--show-current']);

  if (current !== branch) {
    problems.push(
      `The checkout is on ${current === '' ? 'a detached HEAD' : `"${current}"`}, not on ${branch}.`,
    );
  }

  const commit = git(['rev-parse', 'HEAD']);
  const remote = gh(['api', `repos/${repo}/commits/${branch}`, '--jq', '.sha']);

  if (commit !== remote) {
    problems.push(
      `The checkout is at ${commit.slice(0, 7)}, but ${branch} on GitHub is at ${remote.slice(0, 7)}: switch to ${branch} and run git pull --ff-only.`,
    );
  }

  if (git(['status', '--porcelain', '--', rulesetFile]) !== '') {
    problems.push('The ruleset file has uncommitted changes.');
  }

  return { commit, problems };
}

/**
 * Reads the ruleset file from a commit, so that a change made to the file
 * after the checks cannot change what is applied.
 *
 * @param git - Runs Git in the checkout.
 * @param cwd - The folder of the checkout.
 * @param commit - The commit to read.
 * @param rulesetFile - The ruleset file, relative to `cwd`.
 * @returns The text of the file in the commit.
 * @throws {Error} When the file is outside the repository.
 */
function readRulesetFromCommit(
  git: Runner,
  cwd: string,
  commit: string,
  rulesetFile: string,
): string {
  const root = git(['rev-parse', '--show-toplevel']);
  const relative = path.relative(root, path.resolve(cwd, rulesetFile));

  if (
    relative === '' ||
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(
      `The ruleset file "${rulesetFile}" is outside the repository "${root}".`,
    );
  }

  return git(['show', `${commit}:${relative.split(path.sep).join('/')}`]);
}

/**
 * Tells whether an error is GitHub refusing rulesets on a private repository
 * of a free plan.
 *
 * @param error - The caught value.
 * @returns `true` for that refusal.
 */
function isPlanRefusal(error: unknown): boolean {
  return (
    error instanceof Error && error.message.includes('Upgrade to GitHub Pro')
  );
}

/**
 * Applies the settings to the repository of the checkout, or only shows them
 * when `apply` is `false`.
 *
 * @param options - What to apply, and how.
 * @throws {Error} On a real run, when the account is not an admin of the
 * repository or the checkout is not the default branch on GitHub; and on
 * every run, when the ruleset file is invalid or the ruleset cannot be
 * matched safely.
 */
export function applyRepositorySettings(
  options: RepositorySettingsOptions,
): void {
  const { apply, gh, git, cwd, log, warn } = options;
  const success = options.success ?? log;
  const rulesetFile = options.rulesetFile ?? RULESET_FILE;
  const view = (field: string, jq: string): string =>
    gh(['repo', 'view', '--json', field, '--jq', jq]);
  const repo = view('nameWithOwner', '.nameWithOwner');
  const permission = view('viewerPermission', '.viewerPermission');

  if (permission !== 'ADMIN') {
    const message = `You need admin access to ${repo}, not ${permission}.`;

    if (apply) {
      throw new Error(message);
    }

    warn(`${message} A real run stops here.`);
  }

  const branch = view('defaultBranchRef', '.defaultBranchRef.name');
  const { commit, problems } = inspectCheckout(
    gh,
    git,
    repo,
    branch,
    rulesetFile,
  );

  if (apply && problems.length > 0) {
    throw new Error([...problems, 'Nothing was changed.'].join('\n'));
  }

  for (const problem of problems) {
    warn(`${problem} A real run stops here.`);
  }

  // Check the ruleset before changing anything.
  const rulesetText = apply
    ? readRulesetFromCommit(git, cwd, commit, rulesetFile)
    : readFileSync(path.resolve(cwd, rulesetFile), 'utf8');
  const ruleset = parseRulesetConfig(rulesetText, rulesetFile);
  let existing: Ruleset | undefined;
  let canUseRulesets = true;

  try {
    existing = findRuleset(gh, repo, ruleset.name, branch, warn);
  } catch (error: unknown) {
    // GitHub refuses rulesets on a private repository of a free plan. Apply
    // the other settings instead of stopping halfway; rethrow the rest.
    if (!isPlanRefusal(error)) {
      throw error;
    }

    warn(
      `Skipped the ruleset: the plan of ${repo} does not allow rulesets on a private repository.`,
    );
    canUseRulesets = false;
  }

  const prefix = apply ? 'Applying' : 'Would apply';
  const patchRepository = (body: object): void => {
    gh(
      ['api', '--method', 'PATCH', `repos/${repo}`, '--silent', '--input', '-'],
      JSON.stringify(body),
    );
  };
  const put = (endpoint: string): void => {
    gh(['api', '--method', 'PUT', `repos/${repo}/${endpoint}`, '--silent']);
  };

  log(`${prefix} the merge options to ${repo}`);

  if (apply) {
    patchRepository(MERGE_OPTIONS);
  }

  log(`${prefix} private vulnerability reporting (SECURITY.md)`);

  if (apply) {
    put('private-vulnerability-reporting');
  }

  // Alerts only: Renovate opens the updates.
  log(`${prefix} Dependabot alerts`);

  if (apply) {
    put('vulnerability-alerts');
  }

  const visibility = view('visibility', '.visibility');

  if (visibility === 'PUBLIC') {
    log(`${prefix} secret scanning and push protection`);

    if (apply) {
      patchRepository(SECURITY_AND_ANALYSIS);
    }

    log(`${prefix} the CodeQL default setup`);

    if (apply) {
      try {
        gh(
          [
            'api',
            '--method',
            'PATCH',
            `repos/${repo}/code-scanning/default-setup`,
            '--silent',
            '--input',
            '-',
          ],
          JSON.stringify(CODE_SCANNING_DEFAULT_SETUP),
        );
      } catch (error: unknown) {
        // GitHub refuses the default setup with HTTP 422 when no language of
        // the repository is one that CodeQL scans. Keep the other settings,
        // say why, and rethrow every other error.
        if (
          !(error instanceof Error) ||
          !error.message.includes('(HTTP 422)')
        ) {
          throw error;
        }

        warn(`Skipped the CodeQL default setup: ${error.message}`);
      }
    }
  } else {
    warn(
      `Skipped secret scanning and CodeQL: ${repo} is ${visibility.toLowerCase()}, and they need GitHub Advanced Security there.`,
    );
  }

  for (const label of LABELS) {
    log(`${prefix} the label ${label.name}`);

    if (apply) {
      gh([
        'label',
        'create',
        label.name,
        '--repo',
        repo,
        '--force',
        '--color',
        label.color,
        '--description',
        label.description,
      ]);
    }
  }

  if (!canUseRulesets) {
    return;
  }

  // The default branch may have moved since the checks.
  const remote = gh(['api', `repos/${repo}/commits/${branch}`, '--jq', '.sha']);

  if (apply && commit !== remote) {
    throw new Error(
      `${branch} on GitHub moved to ${remote.slice(0, 7)} after the checks, and the checkout is at ${commit.slice(0, 7)}. Run git pull --ff-only, then try again. The ruleset was not applied.`,
    );
  }

  log(
    existing === undefined
      ? `${prefix} the ruleset "${ruleset.name}":`
      : `${prefix} the ruleset "${ruleset.name}" over ${existing.id} ("${existing.name}", target: ${existing.target ?? 'unknown'}, include: ${existing.conditions?.ref_name?.include?.join(', ') ?? 'none'}):`,
  );

  if (!apply) {
    log(rulesetText);

    return;
  }

  gh(
    existing === undefined
      ? [
          'api',
          '--method',
          'POST',
          `repos/${repo}/rulesets`,
          '--silent',
          '--input',
          '-',
        ]
      : [
          'api',
          '--method',
          'PUT',
          `repos/${repo}/rulesets/${existing.id}`,
          '--silent',
          '--input',
          '-',
        ],
    rulesetText,
  );

  try {
    success(
      `Done. The rules on ${branch}:\n${gh(['api', `repos/${repo}/rules/branches/${branch}`, '--jq', '.[].type'])}`,
    );
  } catch (error: unknown) {
    // The ruleset is applied; only the read-back failed, so warn instead of
    // reporting a failure.
    const reason = error instanceof Error ? error.message : String(error);

    warn(
      `Applied the ruleset, but could not read back the rules on ${branch}: ${reason}`,
    );
  }
}
