/**
 * @file The `rites workspace` command: `rites workspace review [-- <options>]`
 * finds the root commit of `HEAD` with Git, and runs `coderabbit review` in
 * the current folder with that commit as `--base-commit`, so that CodeRabbit
 * reviews the whole repository. The options after `--` go to `coderabbit
 * review`. Shows the output of CodeRabbit, and exits with its exit code. Runs
 * `git` and `coderabbit`.
 */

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
 * The help text of the `workspace` command.
 */
export const WORKSPACE_HELP: string = [
  'Usage: rites workspace review [-- <coderabbit review options>]',
  '',
  'Reviews the whole repository with the CodeRabbit CLI: finds the root',
  'commit of HEAD, and runs "coderabbit review --base-commit <root>" in the',
  'current folder, with the options after "--" added at the end. Exits with',
  'the exit code of coderabbit.',
  '',
  'Stops when git or coderabbit is not installed, when HEAD has no commit,',
  'or when it has more than one root commit: then run',
  '"coderabbit review --base-commit <sha>" yourself.',
  '',
  'Example:',
  '  rites workspace review -- --agent',
  '',
  'Options:',
  '  -h, --help  Show this help',
].join('\n');

/**
 * Finds the one root commit of `HEAD`: the commit with no parent that every
 * commit of the branch comes from.
 *
 * @param git - Runs Git in the repository.
 * @returns The SHA of the root commit.
 * @throws {Error} When Git fails, such as outside a repository or before the
 * first commit, when `HEAD` has no commit, or when it has more than one root
 * commit, such as after merging an unrelated history.
 */
export function resolveRootCommit(git: Runner): string {
  let output: string;

  try {
    output = git(['rev-list', '--max-parents=0', 'HEAD']);
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);

    throw new Error(
      `workspace review: cannot find the root commit of HEAD. Run it in a Git repository with at least one commit. Git said: ${reason.split(/\r?\n/u, 1)[0] ?? reason}`,
      { cause: error },
    );
  }

  const roots = output
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line !== '');
  const [root] = roots;

  if (root === undefined) {
    throw new Error(
      'workspace review: HEAD has no root commit. Create a first commit.',
    );
  }

  if (roots.length > 1) {
    throw new Error(
      `workspace review: HEAD has ${roots.length} root commits (${roots.join(', ')}). Run "coderabbit review --base-commit <sha>" with the one to review from.`,
    );
  }

  return root;
}

/**
 * Runs the `workspace` command with its arguments.
 *
 * @param args - The arguments after `workspace`.
 * @returns The exit code: the one of `coderabbit`, or 1 for a usage error.
 * @throws {Error} When a program is missing, when Git fails, such as outside
 * a repository, or when the root commit is not unique.
 */
export async function runWorkspace(args: readonly string[]): Promise<number> {
  const { values, positionals, tokens } = parseArgs({
    args: [...args],
    allowPositionals: true,
    tokens: true,
    options: {
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    print(WORKSPACE_HELP);

    return 0;
  }

  // The positionals before "--" name the action; the ones after it go to
  // coderabbit.
  const terminator = tokens.find((token) => token.kind === 'option-terminator');
  const ownCount =
    terminator === undefined
      ? positionals.length
      : tokens.filter(
          (token) =>
            token.kind === 'positional' && token.index < terminator.index,
        ).length;
  const [action, ...extra] = positionals.slice(0, ownCount);

  if (action !== 'review' || extra.length > 0) {
    printError(
      `rites workspace: ${action === undefined ? 'name the action' : `unknown action "${[action, ...extra].join(' ')}"`}.\n\n${WORKSPACE_HELP}`,
    );

    return 1;
  }

  assertInstalled('workspace review', ['git', 'coderabbit']);

  const forwarded = positionals.slice(ownCount);
  const cwd = process.cwd();
  const root = resolveRootCommit(createRunner('git', cwd));

  // CodeRabbit prints its own review, in its own colors.
  return runProgramInTerminal(
    'coderabbit',
    ['review', '--base-commit', root, ...forwarded],
    cwd,
  );
}
