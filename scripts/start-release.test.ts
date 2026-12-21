/**
 * @file Tests the start-release script, with a fake GitHub CLI: no test calls
 * GitHub or starts a workflow.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type GitHubCli, run } from './start-release.ts';

const script = path.join(import.meta.dirname, 'start-release.ts');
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
  } = answers;
  const calls: string[] = [];
  return {
    calls,
    gh: {
      read: (args) => {
        calls.push(args.join(' '));
        if (args[0] === 'api') {
          return JSON.stringify(files.map((name) => ({ name })));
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

describe('start-release', () => {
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

    expect(calls).toEqual([
      'api --method GET repos/{owner}/{repo}/contents/.changeset --raw-field ref=main',
    ]);
    expect(log).toContain('  themes.md');
    expect(log.join('\n')).not.toContain('README.md');
    expect(log.at(-1)).toContain('--start');
  });

  it('starts the workflow with --start, waits for its run, and shows the pull request', () => {
    const { calls, gh } = fakeGh();
    run(['--start'], gh);

    expect(calls.slice(1)).toEqual([
      'workflow run release-packages.yml --ref main',
      'run watch 42 --compact --exit-status',
      'pr list --state open --base main --head changeset-release/main --json isCrossRepository,url',
    ]);
    expect(log.at(-1)).toContain(PULL_REQUEST_URL);
  });

  it.each([[[]], [['--start']]])(
    'stops before the workflow when main has no changesets, with %j',
    (args) => {
      const { calls, gh } = fakeGh({ files: ['README.md', 'config.json'] });

      expect(() => run(args, gh)).toThrow('main has no changesets');
      expect(calls).toHaveLength(1);
    },
  );

  it('says not to start again when gh does not name the run', () => {
    const { calls, gh } = fakeGh({ started: '' });

    expect(() => run(['--start'], gh)).toThrow('Do not start it again');
    expect(calls).toHaveLength(2);
  });

  it('names the run that failed, and does not look for the pull request', () => {
    const { calls, gh } = fakeGh({ watchStatus: 1 });

    expect(() => run(['--start'], gh)).toThrow('gh run view 42');
    expect(calls).toHaveLength(3);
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

  it('refuses an unknown flag before it calls GitHub', () => {
    const { calls, gh } = fakeGh();

    expect(() => run(['--fix'], gh)).toThrow('--fix');
    expect(calls).toEqual([]);
  });

  describe('command line', () => {
    let binDir: string;

    beforeEach(() => {
      binDir = mkdtempSync(path.join(tmpdir(), 'start-release-'));
    });

    afterEach(() => {
      rmSync(binDir, { recursive: true });
    });

    /**
     * Runs the script with only the commands of `binDir`.
     *
     * @param args - The arguments of the command line.
     * @returns Its exit code and its output.
     */
    const runCli = (args: readonly string[]): SpawnSyncReturns<string> =>
      spawnSync(process.execPath, [script, ...args], {
        encoding: 'utf8',
        env: { ...process.env, PATH: binDir },
      });

    it('asks to install gh when it is missing', () => {
      const { status, stderr } = runCli(['--start']);

      expect(status).toBe(1);
      expect(stderr).toMatch(/^The command "gh" is not installed/u);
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
        expect(stderr).toMatch(/^HTTP 403\n"gh api .*" failed\./u);
        expect(stderr).not.toContain('    at ');
      },
    );

    // The fake gh is a shell script, which Windows cannot start.
    it.skipIf(process.platform === 'win32')(
      'reads the answer of gh, and exits with 0',
      () => {
        writeFileSync(
          path.join(binDir, 'gh'),
          `#!/bin/sh\necho '[{"name":"themes.md"}]'\n`,
          { mode: 0o755 },
        );
        const { status, stdout } = runCli([]);

        expect(status).toBe(0);
        expect(stdout).toContain('themes.md');
      },
    );
  });
});
