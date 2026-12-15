/**
 * @file The `rites review` command: runs `coderabbit review` in the current
 * folder for one scope of changes, or for every tracked file with
 * `--workspace`. The options after `--` go to `coderabbit review`. Shows the
 * output of CodeRabbit, and exits with its exit code. Runs `git` and
 * `coderabbit`. `--workspace` adds a temporary Git worktree in the temporary
 * folder of the system, and removes it at the end.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { print, printError } from '../output.js';
import type { Runner } from '../run-program.js';
import {
  assertInstalled,
  createRunner,
  runProgramInTerminal,
} from '../run-program.js';

/**
 * The help text of the `review` command.
 */
export const REVIEW_HELP: string = [
  'Usage: rites review [scope] [-- <coderabbit review options>]',
  '',
  'Runs "coderabbit review" in the current folder, with the options after',
  '"--" added at the end, and exits with the exit code of coderabbit.',
  '',
  'Scopes (one at most):',
  '  (none)         Committed and uncommitted changes of tracked files',
  '  --committed    Committed changes only',
  '  --uncommitted  Uncommitted changes of tracked files only',
  '  --untracked    Uncommitted changes, and the files not added to Git',
  '  --workspace    Every tracked file of the repository, changed or not',
  '',
  'Examples:',
  '  rites review --uncommitted',
  '  rites review --workspace -- --agent',
  '',
  'Options:',
  '  -h, --help     Show this help',
].join('\n');

/**
 * The arguments of `coderabbit review` for each scope that it supports.
 */
const SCOPE_ARGS = {
  committed: ['--committed'],
  uncommitted: ['--uncommitted'],
  untracked: ['--uncommitted', '--include-untracked'],
} as const;

/**
 * Two commits that show every tracked file as added.
 */
export interface WorkspaceSnapshot {
  /**
  The SHA of a commit with no files.
  */
  base: string;
  /**
  The SHA of its child, with every tracked file as it is on the disk.
  */
  head: string;
}

/**
 * Creates the two commits to compare to review every tracked file. No branch
 * points to them, so the history, the index and the files do not change, and
 * Git deletes them later.
 *
 * @param git - Runs Git in the repository.
 * @returns The commits to compare.
 * @throws {Error} When Git fails, such as outside a repository or before the
 * first commit.
 */
export function createWorkspaceSnapshot(git: Runner): WorkspaceSnapshot {
  // The commits are temporary, so they do not need the identity of the user.
  const commit = (args: readonly string[]): string =>
    git([
      '-c',
      'user.name=rites',
      '-c',
      'user.email=rites@localhost',
      ...args,
    ]).trim();

  try {
    git(['rev-parse', '--verify', 'HEAD']);

    // Holds the uncommitted changes of tracked files, and is empty when there
    // are none. Unlike "git stash push", it changes nothing.
    const changes = commit(['stash', 'create']);
    const source = changes === '' ? 'HEAD' : changes;
    const emptyTree = git(['mktree'], '').trim();
    const base = commit(['commit-tree', emptyTree, '-m', 'Empty workspace']);
    const head = commit([
      'commit-tree',
      // The root folder of the commit.
      `${source}:`,
      '-p',
      base,
      '-m',
      'Whole workspace',
    ]);

    return { base, head };
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);

    throw new Error(
      `review --workspace: cannot read the tracked files. Run it in a Git repository with at least one commit. Git said: ${reason.split(/\r?\n/u, 1)[0] ?? reason}`,
      { cause: error },
    );
  }
}

/**
 * Keeps `rites` running on Ctrl+C, which also reaches and stops `coderabbit`,
 * so that `rites` can remove the worktree before it ends.
 */
function ignoreSignal(): void {
  // The exit code of coderabbit tells that it stopped.
}

/**
 * Reviews every tracked file, in a temporary worktree where each one is an
 * added file.
 *
 * @param cwd - A folder of the repository.
 * @param forwarded - More options of `coderabbit review`.
 * @returns The exit code of `coderabbit`.
 * @throws {Error} When Git fails.
 */
function reviewWorkspace(cwd: string, forwarded: readonly string[]): number {
  const git = createRunner('git', cwd);
  const { base, head } = createWorkspaceSnapshot(git);
  const folder = mkdtempSync(path.join(tmpdir(), 'rites-review-'));
  const worktree = path.join(folder, 'workspace');
  let isAdded = false;

  process.on('SIGINT', ignoreSignal);
  process.on('SIGTERM', ignoreSignal);

  try {
    // The hooks folder does not exist, so no post-checkout hook runs.
    git([
      '-c',
      `core.hooksPath=${path.join(folder, 'no-hooks')}`,
      'worktree',
      'add',
      '--quiet',
      '--detach',
      worktree,
      head,
    ]);
    isAdded = true;

    return runProgramInTerminal(
      'coderabbit',
      ['review', '--fresh', '--base-commit', base, ...forwarded],
      worktree,
    );
  } finally {
    try {
      if (isAdded) {
        git(['worktree', 'remove', '--force', worktree]);
      }
    } finally {
      rmSync(folder, { recursive: true, force: true });
      process.off('SIGINT', ignoreSignal);
      process.off('SIGTERM', ignoreSignal);
    }
  }
}

/**
 * Runs the `review` command with its arguments.
 *
 * @param args - The arguments after `review`.
 * @returns The exit code: the one of `coderabbit`, or 1 for a usage error.
 * @throws {Error} When a program is missing, or when Git fails with
 * `--workspace`, such as outside a repository.
 */
export async function runReview(args: readonly string[]): Promise<number> {
  // Everything after the first "--" goes to coderabbit.
  const terminator = args.indexOf('--');
  const own = terminator === -1 ? args : args.slice(0, terminator);
  const forwarded = terminator === -1 ? [] : args.slice(terminator + 1);
  const { values, positionals } = parseArgs({
    args: [...own],
    allowPositionals: true,
    options: {
      committed: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      uncommitted: { type: 'boolean' },
      untracked: { type: 'boolean' },
      workspace: { type: 'boolean' },
    },
  });

  if (values.help === true) {
    print(REVIEW_HELP);

    return 0;
  }

  if (positionals.length > 0) {
    printError(
      `rites review: unknown argument "${positionals.join(' ')}".\n\n${REVIEW_HELP}`,
    );

    return 1;
  }

  const scopes = (
    ['committed', 'uncommitted', 'untracked', 'workspace'] as const
  ).filter((name) => values[name] === true);
  const [scope] = scopes;

  if (scopes.length > 1) {
    printError(
      `rites review: ${scopes.map((name) => `--${name}`).join(' and ')} cannot run together.\n\n${REVIEW_HELP}`,
    );

    return 1;
  }

  assertInstalled('review', ['git', 'coderabbit']);

  const cwd = process.cwd();

  if (scope === 'workspace') {
    return reviewWorkspace(cwd, forwarded);
  }

  // CodeRabbit prints its own review, in its own colors.
  return runProgramInTerminal(
    'coderabbit',
    ['review', ...(scope === undefined ? [] : SCOPE_ARGS[scope]), ...forwarded],
    cwd,
  );
}
