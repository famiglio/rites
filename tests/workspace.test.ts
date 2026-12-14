/**
 * @file Tests of the `rites workspace` command: the help, the usage errors, a
 * missing program, the root commit of real Git repositories, and the
 * arguments and exit code of a fake `coderabbit` on the `PATH`.
 */

import { execFileSync } from 'node:child_process';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from '../src/cli.js';
import { resolveRootCommit, runWorkspace } from '../src/commands/workspace.js';
import { createRunner } from '../src/run-program.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

/**
 * Runs Git in a folder, with a fixed identity, and returns its output.
 *
 * @param cwd - The folder.
 * @param args - The Git arguments.
 * @returns The trimmed standard output.
 */
function git(cwd: string, args: readonly string[]): string {
  return execFileSync(
    'git',
    [
      '-c',
      'user.name=Rites',
      '-c',
      'user.email=rites@example.com',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  ).trim();
}

describe('resolveRootCommit', () => {
  it('returns the one root commit', () => {
    expect(resolveRootCommit(() => 'abc123\n')).toBe('abc123');
  });

  it('fails when there is no root commit', () => {
    expect(() => resolveRootCommit(() => '')).toThrow(
      'workspace review: HEAD has no root commit.',
    );
  });

  it('names every root commit when there are several', () => {
    expect(() => resolveRootCommit(() => 'aaa\r\nbbb')).toThrow(
      'workspace review: HEAD has 2 root commits (aaa, bbb).',
    );
  });

  describe('in a Git repository', () => {
    let folder = '';

    beforeEach(async () => {
      folder = await mkdtemp(path.join(tmpdir(), 'rites-workspace-git-'));
      git(folder, ['init', '--quiet', '--initial-branch=main']);
    });

    afterEach(async () => {
      await rm(folder, { recursive: true, force: true });
    });

    it('finds the first commit, not the last', async () => {
      git(folder, ['commit', '--quiet', '--allow-empty', '-m', 'first']);
      const first = git(folder, ['rev-parse', 'HEAD']);

      git(folder, ['commit', '--quiet', '--allow-empty', '-m', 'second']);

      expect(resolveRootCommit(createRunner('git', folder))).toBe(first);
    });

    it('refuses a history with two roots', async () => {
      git(folder, ['commit', '--quiet', '--allow-empty', '-m', 'first']);
      git(folder, ['checkout', '--quiet', '--orphan', 'other']);
      git(folder, ['commit', '--quiet', '--allow-empty', '-m', 'other']);
      git(folder, [
        'merge',
        '--quiet',
        '--allow-unrelated-histories',
        '-m',
        'merge',
        'main',
      ]);

      expect(() => resolveRootCommit(createRunner('git', folder))).toThrow(
        /HEAD has 2 root commits/u,
      );
    });

    it('explains a failure of Git, such as before the first commit', () => {
      expect(() => resolveRootCommit(createRunner('git', folder))).toThrow(
        /^workspace review: cannot find the root commit of HEAD\. Run it in a Git repository with at least one commit\. Git said: fatal: .*HEAD/u,
      );
    });
  });
});

describe('runWorkspace', () => {
  it('prints its help with --help', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await runWorkspace(['--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain(
      'Usage: rites workspace review [-- <coderabbit review options>]',
    );
  });

  it.each([
    [[], 'name the action'],
    [['check'], 'unknown action "check"'],
    [['review', 'extra'], 'unknown action "review extra"'],
    [['--', 'review'], 'name the action'],
  ])('exits with 1 for %j', async (args, message) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await runWorkspace(args)).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain(message);
  });

  it('rejects an unknown option before "--"', async () => {
    await expect(runWorkspace(['review', '--plain'])).rejects.toThrow(
      /Unknown option/u,
    );
  });

  it('names the CodeRabbit CLI when it is not installed', async () => {
    vi.stubEnv('PATH', '');

    await expect(runWorkspace(['review'])).rejects.toThrow(
      'workspace review needs git and coderabbit, which are not installed.',
    );
  });

  it('is a command of rites', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await main(['workspace', '--help'])).toBe(0);
    expect(log.mock.calls[0]?.[0]).toContain('Usage: rites workspace');
  });
});

describe.skipIf(process.platform === 'win32')(
  'runWorkspace with a fake coderabbit',
  () => {
    let folder = '';
    let repository = '';
    let root = '';

    beforeEach(async () => {
      folder = await mkdtemp(path.join(tmpdir(), 'rites-workspace-'));
      repository = path.join(folder, 'repo');
      await mkdir(repository);
      git(repository, ['init', '--quiet']);
      git(repository, ['commit', '--quiet', '--allow-empty', '-m', 'first']);
      root = git(repository, ['rev-parse', 'HEAD']);
      git(repository, ['commit', '--quiet', '--allow-empty', '-m', 'second']);

      // It records its arguments and folder, and exits with FAKE_EXIT.
      const bin = path.join(folder, 'bin');

      await mkdir(bin);
      await writeFile(
        path.join(bin, 'coderabbit'),
        '#!/bin/sh\nif [ "$1" = "--version" ]; then exit 0; fi\nprintf "%s|%s" "$*" "$PWD" > "$FAKE_LOG"\nexit "${FAKE_EXIT:-0}"\n',
      );
      await chmod(path.join(bin, 'coderabbit'), 0o755);
      vi.stubEnv('PATH', `${bin}${path.delimiter}${process.env['PATH'] ?? ''}`);
      vi.stubEnv('FAKE_LOG', path.join(folder, 'calls.log'));
      vi.spyOn(process, 'cwd').mockReturnValue(repository);
    });

    afterEach(async () => {
      await rm(folder, { recursive: true, force: true });
    });

    it('reviews from the root commit, in the current folder', async () => {
      expect(await runWorkspace(['review'])).toBe(0);
      expect(await readFile(path.join(folder, 'calls.log'), 'utf8')).toBe(
        `review --base-commit ${root}|${repository}`,
      );
    });

    it('adds the options after "--"', async () => {
      expect(
        await runWorkspace(['review', '--', '--agent', '--gate', 'major']),
      ).toBe(0);
      expect(await readFile(path.join(folder, 'calls.log'), 'utf8')).toBe(
        `review --base-commit ${root} --agent --gate major|${repository}`,
      );
    });

    it('exits with the exit code of coderabbit', async () => {
      vi.stubEnv('FAKE_EXIT', '3');

      expect(await runWorkspace(['review'])).toBe(3);
    });
  },
);
