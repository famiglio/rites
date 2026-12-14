/**
 * @file Tests of the repository settings, with a fake `gh` and `git` that
 * record every call: a dry run changes nothing, a real run applies each
 * setting and the ruleset, and the checks stop a real run before any change.
 * Each test writes its ruleset file in its own temporary folder.
 */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Runner } from '../src/run-program.js';
import {
  applyRepositorySettings,
  findRuleset,
  MERGE_OPTIONS,
  RULESET_FILE,
} from '../src/settings/repository-settings.js';

const REPO = 'owner/repo';
const COMMIT = 'abc1234def5678';
const RULESET = JSON.stringify({
  name: 'Protect the default branch',
  target: 'branch',
  enforcement: 'active',
  conditions: { ref_name: { include: ['~DEFAULT_BRANCH'], exclude: [] } },
  rules: [{ type: 'deletion' }],
});

/**
The folder of the running test, in the system's temporary folder.
*/
const temp = { root: '' };

/**
 * One call to the fake `gh` or `git`.
 */
interface Call {
  /**
  The arguments, joined with spaces.
  */
  command: string;
  /**
  The standard input, if any.
  */
  input?: string;
}

/**
 * The answers of the fake `gh` that a test changes. A function answers
 * the commands it knows, and returns `undefined` for the others.
 */
type Answers = (command: string) => string | Error | undefined;

/**
 * Creates a fake `gh` that answers like a public repository where the account
 * is an admin, and records every call.
 *
 * @param answers - The answers that the test changes.
 * @returns The runner, and its calls.
 */
function fakeGh(answers: Answers = () => {}): {
  gh: Runner;
  calls: Call[];
} {
  const calls: Call[] = [];
  const defaults: Readonly<Record<string, string>> = {
    'repo view --json nameWithOwner --jq .nameWithOwner': REPO,
    'repo view --json viewerPermission --jq .viewerPermission': 'ADMIN',
    'repo view --json defaultBranchRef --jq .defaultBranchRef.name': 'main',
    'repo view --json visibility --jq .visibility': 'PUBLIC',
    [`api repos/${REPO}/commits/main --jq .sha`]: COMMIT,
    [`api repos/${REPO}/rulesets?includes_parents=false&per_page=100&page=1`]:
      '[]',
    [`api repos/${REPO}/rules/branches/main --jq .[].type`]: 'deletion',
  };

  const gh: Runner = (args, input) => {
    const command = args.join(' ');

    calls.push({ command, ...(input !== undefined && { input }) });

    const answer = answers(command) ?? defaults[command];

    if (answer instanceof Error) {
      throw answer;
    }

    if (answer !== undefined) {
      return answer;
    }

    if (args.includes('--method') || args[0] === 'label') {
      return '';
    }

    throw new Error(`Unexpected gh call: ${command}`);
  };

  return { gh, calls };
}

/**
 * Creates a fake `git` of a clean checkout of `main` at {@link COMMIT}.
 *
 * @param answers - The answers that the test changes.
 * @returns The runner.
 */
function fakeGit(answers: Answers = () => {}): Runner {
  return (args) => {
    const command = args.join(' ');
    const answer =
      answers(command) ??
      {
        'branch --show-current': 'main',
        'rev-parse HEAD': COMMIT,
        [`status --porcelain -- ${RULESET_FILE}`]: '',
        'rev-parse --show-toplevel': temp.root,
        [`show ${COMMIT}:.github/rulesets/protect-default-branch.json`]:
          RULESET,
      }[command];

    if (answer instanceof Error) {
      throw answer;
    }

    if (answer === undefined) {
      throw new Error(`Unexpected git call: ${command}`);
    }

    return answer;
  };
}

/**
 * Runs the settings with the fakes, and collects the output.
 *
 * @param isApply - Whether to apply.
 * @param gh - The fake `gh`.
 * @param git - The fake `git`.
 * @returns The printed steps and warnings.
 */
function run(
  isApply: boolean,
  gh: Runner,
  git: Runner = fakeGit(),
): { logs: string[]; warnings: string[] } {
  const logs: string[] = [];
  const warnings: string[] = [];

  applyRepositorySettings({
    apply: isApply,
    gh,
    git,
    cwd: temp.root,
    log: (message) => {
      logs.push(message);
    },
    warn: (message) => {
      warnings.push(message);
    },
  });

  return { logs, warnings };
}

/**
 * Lists the calls that change the repository.
 *
 * @param calls - The calls of the fake `gh`.
 * @returns The commands that change something.
 */
function writes(calls: readonly Call[]): string[] {
  return calls
    .map((call) => call.command)
    .filter(
      (command) => command.includes('--method') || command.startsWith('label'),
    );
}

beforeEach(async () => {
  temp.root = await mkdtemp(path.join(tmpdir(), 'rites-settings-'));
  await mkdir(path.join(temp.root, '.github/rulesets'), { recursive: true });
  await writeFile(path.join(temp.root, RULESET_FILE), RULESET);
});

afterEach(async () => {
  await rm(temp.root, { recursive: true, force: true });
});

describe('applyRepositorySettings without apply', () => {
  it('shows every change and the ruleset, and changes nothing', () => {
    const { gh, calls } = fakeGh();
    const { logs, warnings } = run(false, gh);

    expect(writes(calls)).toEqual([]);
    expect(warnings).toEqual([]);
    expect(logs).toContain(`Would apply the merge options to ${REPO}`);
    expect(logs).toContain('Would apply the label blocked');
    expect(logs.at(-1)).toBe(RULESET);
  });

  it('warns about what would stop a real run, and goes on', () => {
    const { gh, calls } = fakeGh((command) =>
      command.includes('viewerPermission') ? 'WRITE' : undefined,
    );
    const git = fakeGit((command) =>
      command === 'branch --show-current' ? 'feature' : undefined,
    );
    const { warnings } = run(false, gh, git);

    expect(writes(calls)).toEqual([]);
    expect(warnings).toEqual([
      `You need admin access to ${REPO}, not WRITE. A real run stops here.`,
      'The checkout is on "feature", not on main. A real run stops here.',
    ]);
  });
});

describe('applyRepositorySettings with apply', () => {
  it('applies each setting, then creates the ruleset from the commit', () => {
    const { gh, calls } = fakeGh();
    const { logs } = run(true, gh);

    expect(writes(calls)).toEqual([
      `api --method PATCH repos/${REPO} --silent --input -`,
      `api --method PUT repos/${REPO}/private-vulnerability-reporting --silent`,
      `api --method PUT repos/${REPO}/vulnerability-alerts --silent`,
      `api --method PATCH repos/${REPO} --silent --input -`,
      `api --method PATCH repos/${REPO}/code-scanning/default-setup --silent --input -`,
      'label create dependencies --repo owner/repo --force --color 0366d6 --description Updates a dependency',
      'label create blocked --repo owner/repo --force --color b60205 --description Waits for a decision or another change',
      `api --method POST repos/${REPO}/rulesets --silent --input -`,
    ]);
    expect(
      calls[calls.findIndex((call) => call.command.includes('PATCH'))]?.input,
    ).toBe(JSON.stringify(MERGE_OPTIONS));
    expect(calls.find((call) => call.command.includes('POST'))?.input).toBe(
      RULESET,
    );
    expect(logs.at(-1)).toBe('Done. The rules on main:\ndeletion');
  });

  it('updates the ruleset that already protects the default branch', () => {
    const { gh, calls } = fakeGh((command) => {
      if (command.includes('rulesets?')) {
        return JSON.stringify([
          { id: 7, name: 'Old', source_type: 'Repository' },
        ]);
      }

      return command === `api repos/${REPO}/rulesets/7`
        ? JSON.stringify({
            id: 7,
            name: 'Old',
            target: 'branch',
            conditions: {
              ref_name: { include: ['refs/heads/main'], exclude: [] },
            },
          })
        : undefined;
    });

    run(true, gh);

    expect(writes(calls).at(-1)).toBe(
      `api --method PUT repos/${REPO}/rulesets/7 --silent --input -`,
    );
  });

  it('stops before any change without admin access', () => {
    const { gh, calls } = fakeGh((command) =>
      command.includes('viewerPermission') ? 'WRITE' : undefined,
    );

    expect(() => run(true, gh)).toThrow(
      `You need admin access to ${REPO}, not WRITE.`,
    );
    expect(writes(calls)).toEqual([]);
  });

  it('stops before any change when the checkout is behind GitHub', () => {
    const { gh, calls } = fakeGh();
    const git = fakeGit((command) =>
      command === 'rev-parse HEAD' ? 'fffffff0000' : undefined,
    );

    expect(() => run(true, gh, git)).toThrow(
      'The checkout is at fffffff, but main on GitHub is at abc1234',
    );
    expect(writes(calls)).toEqual([]);
  });

  it('stops before any change when the ruleset file is invalid', async () => {
    const { gh, calls } = fakeGh();
    const git = fakeGit((command) =>
      command.startsWith('show ') ? '{"name": ""}' : undefined,
    );

    expect(() => run(true, gh, git)).toThrow(
      '"name" must be a non-empty string',
    );
    expect(writes(calls)).toEqual([]);
  });

  it('does not apply the ruleset when the branch moved after the checks', () => {
    let shaCalls = 0;
    const { gh, calls } = fakeGh((command) => {
      if (command.endsWith('commits/main --jq .sha')) {
        shaCalls += 1;

        return shaCalls === 1 ? COMMIT : ' 9999999aaaa';
      }

      return;
    });

    expect(() => run(true, gh)).toThrow(
      /moved .* The ruleset was not applied/u,
    );
    expect(writes(calls).some((command) => command.includes('rulesets'))).toBe(
      false,
    );
  });

  it('skips secret scanning and CodeQL on a private repository', () => {
    const { gh, calls } = fakeGh((command) =>
      command.includes('visibility') ? 'PRIVATE' : undefined,
    );
    const { warnings } = run(true, gh);

    expect(writes(calls)).not.toContain(
      `api --method PATCH repos/${REPO}/code-scanning/default-setup --silent --input -`,
    );
    expect(warnings).toEqual([
      `Skipped secret scanning and CodeQL: ${REPO} is private, and they need GitHub Advanced Security there.`,
    ]);
  });

  it('skips the ruleset when the plan does not allow rulesets', () => {
    const { gh, calls } = fakeGh((command) =>
      command.includes('rulesets?')
        ? new Error('Upgrade to GitHub Pro or make this repository public.')
        : undefined,
    );
    const { warnings } = run(true, gh);

    expect(writes(calls).some((command) => command.includes('rulesets'))).toBe(
      false,
    );
    expect(warnings[0]).toContain('Skipped the ruleset');
  });

  it('warns and goes on when GitHub refuses the CodeQL setup', () => {
    const { gh, calls } = fakeGh((command) =>
      command.includes('code-scanning')
        ? new Error('no CodeQL language (HTTP 422)')
        : undefined,
    );
    const { warnings } = run(true, gh);

    expect(warnings).toEqual([
      'Skipped the CodeQL default setup: no CodeQL language (HTTP 422)',
    ]);
    expect(writes(calls).at(-1)).toContain('rulesets');
  });

  it('stops when the CodeQL setup fails for another reason', () => {
    const { gh } = fakeGh((command) =>
      command.includes('code-scanning')
        ? new Error('Bad credentials (HTTP 401)')
        : undefined,
    );

    expect(() => run(true, gh)).toThrow('Bad credentials (HTTP 401)');
  });
});

/**
 * Creates a fake `gh` that lists the given rulesets.
 *
 * @param rulesets - The rulesets, as GitHub returns them.
 * @returns The runner.
 */
function listing(rulesets: ReadonlyArray<Record<string, unknown>>): Runner {
  return fakeGh((command) => {
    if (command.includes('rulesets?')) {
      return JSON.stringify(
        rulesets.map(({ id, name }) => ({
          id,
          name,
          source_type: 'Repository',
        })),
      );
    }

    const match = /rulesets\/(\d+)$/u.exec(command);
    const ruleset = rulesets.find((item) => String(item['id']) === match?.[1]);

    return ruleset === undefined ? undefined : JSON.stringify(ruleset);
  }).gh;
}

/**
 * Creates a ruleset on branches, as GitHub returns it.
 *
 * @param id - The number GitHub gives the ruleset.
 * @param name - Its display name.
 * @param include - The ref patterns it targets.
 * @returns The ruleset, with the fields that the command reads.
 */
const branchRuleset = (
  id: number,
  name: string,
  include: string[],
): Record<string, unknown> => ({
  id,
  name,
  target: 'branch',
  conditions: { ref_name: { include, exclude: [] } },
});

describe('findRuleset', () => {
  it('returns undefined when no ruleset matches', () => {
    const gh = listing([
      branchRuleset(1, 'Releases', ['refs/heads/release/*']),
    ]);

    expect(findRuleset(gh, REPO, 'Protect', 'main', () => {})).toBeUndefined();
  });

  it('rejects more than one matching ruleset', () => {
    const gh = listing([
      branchRuleset(1, 'Protect', ['~DEFAULT_BRANCH']),
      branchRuleset(2, 'Other', ['refs/heads/main']),
    ]);

    expect(() => findRuleset(gh, REPO, 'Protect', 'main', () => {})).toThrow(
      'Found more than one matching ruleset on owner/repo: 1 ("Protect"), 2 ("Other")',
    );
  });

  it('refuses to overwrite a ruleset that targets other branches', () => {
    const gh = listing([
      branchRuleset(1, 'Protect', ['~DEFAULT_BRANCH', 'refs/heads/release/*']),
    ]);

    expect(() => findRuleset(gh, REPO, 'Protect', 'main', () => {})).toThrow(
      'Refusing to overwrite the ruleset 1 ("Protect")',
    );
  });

  it('warns when the ruleset targets every branch', () => {
    const warnings: string[] = [];
    const gh = listing([branchRuleset(3, 'All', ['refs/heads/*'])]);

    expect(
      findRuleset(gh, REPO, 'Protect', 'main', (message) => {
        warnings.push(message);
      })?.id,
    ).toBe(3);
    expect(warnings[0]).toContain('targets every branch');
  });

  it('treats ~ALL as every branch', () => {
    const warnings: string[] = [];
    const gh = listing([branchRuleset(4, 'Protect', ['~ALL'])]);

    expect(
      findRuleset(gh, REPO, 'Protect', 'main', (message) => {
        warnings.push(message);
      })?.id,
    ).toBe(4);
    expect(warnings[0]).toContain('targets every branch');
  });
});
