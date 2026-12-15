/**
 * @file Tests of the `rites review` command: the help, the usage errors, a
 * missing program, the snapshot of real Git repositories, and the arguments
 * and exit code of a fake `coderabbit` on the `PATH`.
 */

import { execFileSync } from 'node:child_process';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/cli.js';
import { createWorkspaceSnapshot, runReview } from '../src/commands/review.js';
import { createRunner } from '../src/run-program.js';

/**
 * The temporary folder of the test, and the repository in it.
 */
const paths = { folder: '', repository: '' };

beforeEach(async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'rites-test-'));

  paths.folder = await realpath(folder);
  paths.repository = path.join(paths.folder, 'repo');
  await mkdir(paths.repository);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await rm(paths.folder, { recursive: true, force: true });
});

/**
 * Runs Git in the test repository, with a fixed identity.
 *
 * @param args - The Git arguments.
 * @returns The trimmed standard output.
 */
function git(...args: readonly string[]): string {
  return execFileSync(
    'git',
    [
      '-c',
      'user.name=Rites',
      '-c',
      'user.email=rites@example.com',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.autocrlf=false',
      ...args,
    ],
    {
      cwd: paths.repository,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    },
  ).trim();
}

/**
 * Creates a repository where `first.txt` never changes after the root commit,
 * `second.txt` has an uncommitted edit, and `new.txt` is not added to Git.
 */
async function createRepository(): Promise<void> {
  git('init', '--quiet', '--initial-branch=main');
  await writeFile(path.join(paths.repository, 'first.txt'), 'first\n');
  git('add', 'first.txt');
  git('commit', '--quiet', '-m', 'first');
  await writeFile(path.join(paths.repository, 'second.txt'), 'second\n');
  git('add', 'second.txt');
  git('commit', '--quiet', '-m', 'second');
  await writeFile(path.join(paths.repository, 'second.txt'), 'edited\n');
  await writeFile(path.join(paths.repository, 'new.txt'), 'new\n');
}

/**
 * Reads what the fake `coderabbit` recorded.
 *
 * @returns Its arguments, its folder and the files it found there.
 */
async function readCall(): Promise<string[]> {
  const text = await readFile(path.join(paths.folder, 'calls.log'), 'utf8');

  return text.trim().split('\n');
}

describe('createWorkspaceSnapshot', () => {
  it('shows every tracked file as added, with its uncommitted edits', async () => {
    await createRepository();
    const before = [git('rev-parse', 'HEAD'), git('status', '--short')];
    const { base, head } = createWorkspaceSnapshot(
      createRunner('git', paths.repository),
    );

    expect(git('diff', '--name-status', base, head).split('\n')).toEqual([
      'A\tfirst.txt',
      'A\tsecond.txt',
    ]);
    expect(git('show', `${head}:second.txt`)).toBe('edited');
    expect(git('rev-parse', `${head}^`)).toBe(base);
    expect([git('rev-parse', 'HEAD'), git('status', '--short')]).toEqual(
      before,
    );
    expect(git('stash', 'list')).toBe('');
  });

  it('uses HEAD when nothing is uncommitted', async () => {
    await createRepository();
    git('checkout', '--quiet', '--', 'second.txt');
    const { head } = createWorkspaceSnapshot(
      createRunner('git', paths.repository),
    );

    expect(git('rev-parse', `${head}:`)).toBe(git('rev-parse', 'HEAD:'));
  });

  it('explains a failure of Git, such as before the first commit', () => {
    git('init', '--quiet');

    expect(() =>
      createWorkspaceSnapshot(createRunner('git', paths.repository)),
    ).toThrow(
      /^review --workspace: cannot read the tracked files\. .*Git said: fatal: /u,
    );
  });
});

describe('runReview', () => {
  it('prints its help with --help, as a command of rites', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['review', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites review [scope]');
  });

  it.each([
    [['extra'], 'unknown argument "extra"'],
    [
      ['--committed', '--uncommitted'],
      '--committed and --uncommitted cannot run together',
    ],
    [
      ['--untracked', '--workspace'],
      '--untracked and --workspace cannot run together',
    ],
  ])('exits with 1 for %j', async (args, message) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runReview(args)).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain(message);
  });

  it('rejects an unknown option before "--"', async () => {
    await expect(runReview(['--agent'])).rejects.toThrow(/Unknown option/u);
  });

  it('names the CodeRabbit CLI when it is not installed', async () => {
    vi.stubEnv('PATH', '');

    await expect(runReview([])).rejects.toThrow(
      'review needs git and coderabbit, which are not installed.',
    );
  });
});

describe.skipIf(process.platform === 'win32')(
  'runReview with a fake coderabbit',
  () => {
    beforeEach(async () => {
      await createRepository();

      // It records its arguments, folder and files, and exits with FAKE_EXIT.
      const bin = path.join(paths.folder, 'bin');

      await mkdir(bin);
      await writeFile(
        path.join(bin, 'coderabbit'),
        '#!/bin/sh\nif [ "$1" = "--version" ]; then exit 0; fi\nprintf "%s\\n%s\\n%s\\n" "$*" "$PWD" "$(echo *)" > "$FAKE_LOG"\nexit "${FAKE_EXIT:-0}"\n',
      );
      await chmod(path.join(bin, 'coderabbit'), 0o755);
      vi.stubEnv('PATH', `${bin}${path.delimiter}${process.env['PATH'] ?? ''}`);
      vi.stubEnv('FAKE_LOG', path.join(paths.folder, 'calls.log'));
      vi.spyOn(process, 'cwd').mockReturnValue(paths.repository);
    });

    it.each([
      [[], 'review'],
      [['--committed'], 'review --committed'],
      [['--uncommitted'], 'review --uncommitted'],
      [['--untracked'], 'review --uncommitted --include-untracked'],
      [
        ['--committed', '--', '--agent', '--gate', 'major'],
        'review --committed --agent --gate major',
      ],
    ])('runs coderabbit for %j', async (args, expected) => {
      expect(await runReview(args)).toBe(0);
      const [command, cwd] = await readCall();

      expect([command, cwd]).toEqual([expected, paths.repository]);
    });

    it('reviews every tracked file in a worktree, then removes it', async () => {
      expect(await runReview(['--workspace', '--', '--agent'])).toBe(0);
      const [args, cwd, files] = await readCall();

      expect(args).toMatch(
        /^review --fresh --base-commit [\da-f]{40} --agent$/u,
      );
      expect(cwd).not.toBe(paths.repository);
      expect(files).toBe('first.txt second.txt');
      expect(git('worktree', 'list').split('\n')).toHaveLength(1);
      await expect(realpath(cwd ?? '')).rejects.toThrow(/ENOENT/u);
    });

    it.each([[[]], [['--workspace']]])(
      'exits with the exit code of coderabbit for %j',
      async (args) => {
        vi.stubEnv('FAKE_EXIT', '3');

        expect(await runReview(args)).toBe(3);
        expect(git('worktree', 'list').split('\n')).toHaveLength(1);
      },
    );
  },
);
