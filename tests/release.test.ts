/**
 * @file Tests the `rites release` command, with a fake GitHub CLI: no test
 * calls GitHub or starts a workflow.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { findStartProblem } from '../src/commands/release/find-start-problem.js';
import type { GitHubCli } from '../src/commands/release/github-cli.js';
import { run } from '../src/commands/release/run.js';

const cli = path.join(import.meta.dirname, '..', 'src', 'index.ts');
const tsxLoader = import.meta.resolve('tsx');
const WORKFLOW = 'on:\n  push:\n  workflow_dispatch:\n';
const CHECK_CALLS = [
  'api --method GET repos/{owner}/{repo}/contents/.github/workflows --raw-field ref=main',
  'api --method GET repos/{owner}/{repo}/contents/.github/workflows/release-packages.yml --raw-field ref=main --header Accept: application/vnd.github.raw+json',
  'api --method GET repos/{owner}/{repo}/contents/.changeset --raw-field ref=main',
];
const RUN_URL = 'https://github.com/famiglio/spellbook/actions/runs/42\n';
const PULL_REQUEST_URL = 'https://github.com/famiglio/spellbook/pull/7';

/**
 * What the fake GitHub CLI answers.
 */
interface Answers {
  readonly files?: readonly string[];
  readonly pullRequests?: readonly object[];
  readonly started?: string;
  readonly watchStatus?: number;
  readonly workflow?: string;
  readonly workflows?: readonly string[];
}

/**
 * Creates a GitHub CLI that answers without GitHub.
 *
 * @param answers - What to change in the answers of a release that works.
 * @returns The fake, and the commands that it received.
 */
function fakeGh(answers: Answers = {}): { calls: string[]; gh: GitHubCli } {
  const {
    files = ['README.md', 'config.json', 'themes.md'],
    pullRequests = [{ isCrossRepository: false, url: PULL_REQUEST_URL }],
    started = RUN_URL,
    watchStatus = 0,
    workflow = WORKFLOW,
    workflows = ['release-packages.yml', 'release-plugin.yml'],
  } = answers;
  const calls: string[] = [];
  return {
    calls,
    gh: {
      read: (args) => {
        calls.push(args.join(' '));
        const endpoint = args[3] ?? '';
        if (endpoint.endsWith('.yml')) return workflow;
        if (args[0] === 'api') {
          const names = endpoint.endsWith('/workflows') ? workflows : files;
          return JSON.stringify(names.map((name) => ({ name })));
        }
        return args[0] === 'pr' ? JSON.stringify(pullRequests) : started;
      },
      show: (args) => {
        calls.push(args.join(' '));
        return watchStatus;
      },
    },
  };
}

describe('release', () => {
  let log: string[];

  beforeEach(() => {
    log = [];
    vi.spyOn(console, 'log').mockImplementation((text: string) => {
      log.push(text);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists the changesets and starts nothing without flags', () => {
    const { calls, gh } = fakeGh();
    run([], gh);

    expect(calls).toEqual(CHECK_CALLS);
    expect(log).toContain('  themes.md');
    expect(log.join('\n')).not.toContain('README.md');
    expect(log.at(-1)).toContain('--start');
  });

  it('starts the workflow with --start, waits for its run, and shows the pull request', () => {
    const { calls, gh } = fakeGh();
    run(['--start'], gh);

    expect(calls.slice(3)).toEqual([
      'workflow run release-packages.yml --ref main',
      'run watch 42 --compact --exit-status',
      'pr list --state open --base main --head changeset-release/main --json isCrossRepository,url',
    ]);
    expect(log.at(-1)).toContain(PULL_REQUEST_URL);
  });

  it.each([[[]], [['--start']]])(
    'starts nothing when main has no changesets, with %j',
    (args) => {
      const { calls, gh } = fakeGh({ files: ['README.md', 'config.json'] });

      expect(() => run(args, gh)).toThrow('main has no changesets');
      expect(calls).toEqual(CHECK_CALLS);
    },
  );

  it('says not to start again when gh does not name the run', () => {
    const { calls, gh } = fakeGh({ started: '' });

    expect(() => run(['--start'], gh)).toThrow('Do not start it again');
    expect(calls).toHaveLength(4);
  });

  it('names the run that failed, and does not look for the pull request', () => {
    const { calls, gh } = fakeGh({ watchStatus: 1 });

    expect(() => run(['--start'], gh)).toThrow('gh run view 42');
    expect(calls).toHaveLength(5);
  });

  it.each([
    ['there is none', []],
    [
      'only a fork has one',
      [{ isCrossRepository: true, url: PULL_REQUEST_URL }],
    ],
  ])('fails without a version pull request: %s', (_case, pullRequests) => {
    const { gh } = fakeGh({ pullRequests });

    expect(() => run(['--start'], gh)).toThrow('no version pull request');
  });

  it('starts the workflow of --workflow', () => {
    const { calls, gh } = fakeGh();
    run(['--start', '--workflow', 'release-plugin.yml'], gh);

    expect(calls).toContain('workflow run release-plugin.yml --ref main');
  });

  it.each(['', '../test.yml', '-f.yml', 'release'])(
    'refuses "%s" as a workflow before it calls GitHub',
    (name) => {
      const { calls, gh } = fakeGh();

      expect(() => run([`--workflow=${name}`], gh)).toThrow(
        '--workflow must be the name of a file',
      );
      expect(calls).toEqual([]);
    },
  );

  it('does not start a workflow that main does not have', () => {
    const { calls, gh } = fakeGh({ workflows: ['test.yml'] });

    expect(() => run(['--start'], gh)).toThrow(
      'main has no .github/workflows/release-packages.yml',
    );
    expect(calls.join('\n')).not.toContain('workflow run');
  });

  it('does not start a workflow that a person cannot start', () => {
    const { calls, gh } = fakeGh({ workflow: 'on: push\n' });

    expect(() => run(['--start'], gh)).toThrow('no "workflow_dispatch"');
    expect(calls.join('\n')).not.toContain('workflow run');
  });

  it('prints the help and calls nothing with --help', () => {
    const { calls, gh } = fakeGh();

    expect(run(['--help'], gh)).toBe(0);
    expect(log[0]).toContain('Usage: rites release');
    expect(calls).toEqual([]);
  });

  it('refuses an unknown flag before it calls GitHub', () => {
    const { calls, gh } = fakeGh();

    expect(() => run(['--fix'], gh)).toThrow('--fix');
    expect(calls).toEqual([]);
  });

  describe('command line', () => {
    let binDir: string;

    beforeEach(() => {
      binDir = mkdtempSync(path.join(tmpdir(), 'rites-release-'));
    });

    afterEach(() => {
      rmSync(binDir, { recursive: true });
    });

    /**
     * Runs the command with only the commands of `binDir`.
     *
     * @param args - The arguments of the command line.
     * @returns Its exit code and its output.
     */
    const runCli = (args: readonly string[]): SpawnSyncReturns<string> =>
      spawnSync(
        process.execPath,
        ['--import', tsxLoader, cli, 'release', ...args],
        { encoding: 'utf8', env: { ...process.env, PATH: binDir } },
      );

    it('asks to install gh when it is missing', () => {
      const { status, stderr } = runCli(['--start']);

      expect(status).toBe(1);
      expect(stderr).toMatch(/^❌ rites: The command "gh" is not installed/u);
    });

    // The fake gh is a shell script, which Windows cannot start.
    it.skipIf(process.platform === 'win32')(
      'shows the message of gh, and exits with 1 when it fails',
      () => {
        writeFileSync(
          path.join(binDir, 'gh'),
          '#!/bin/sh\necho "HTTP 403" >&2\nexit 4\n',
          { mode: 0o755 },
        );
        const { status, stderr } = runCli(['--start']);

        expect(status).toBe(1);
        expect(stderr).toMatch(/^HTTP 403\n❌ rites: "gh api .*" failed\./u);
        expect(stderr).not.toContain('    at ');
      },
    );

    // The fake gh is a shell script, which Windows cannot start.
    it.skipIf(process.platform === 'win32')(
      'reads the answer of gh, and exits with 0',
      () => {
        writeFileSync(
          path.join(binDir, 'gh'),
          `#!/bin/sh\ncase "$4" in\n  *.yml) echo 'on: workflow_dispatch' ;;\n  *) echo '[{"name":"themes.md"},{"name":"release-packages.yml"}]' ;;\nesac\n`,
          { mode: 0o755 },
        );
        const { status, stdout } = runCli([]);

        expect(status).toBe(0);
        expect(stdout).toContain('themes.md');
      },
    );
  });
});

describe('findStartProblem', () => {
  it.each([
    'on: workflow_dispatch',
    'on: [push, workflow_dispatch]',
    'on:\n  workflow_dispatch:',
    'on: { workflow_dispatch: { inputs: { tag: { required: false } } } }',
    'on: { workflow_dispatch: { inputs: { tag: { required: true, default: a } } } }',
  ])('accepts %j', (content) => {
    expect(findStartProblem(content)).toBeUndefined();
  });

  it.each(['', 'on: push', 'on: [push]', 'on: { push: {} }', 'name: Release'])(
    'refuses %j, which has no trigger for a person',
    (content) => {
      expect(findStartProblem(content)).toContain('no "workflow_dispatch"');
    },
  );

  it('names the inputs that are required and have no default', () => {
    expect(
      findStartProblem(
        'on: { workflow_dispatch: { inputs: { tag: { required: true }, note: {} } } }',
      ),
    ).toContain('the inputs tag,');
  });
});
