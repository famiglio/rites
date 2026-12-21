/**
 * @file Starts a release without waiting until Wednesday: checks that `main`
 * has changesets on GitHub, starts the Release Packages workflow, waits for it,
 * and shows the version pull request. Without `--start` it only checks. Uses
 * the GitHub CLI, and changes no files. The version, the merge, the tag and
 * the publish are not its work: the workflows and a person do them.
 */

import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

import { requireCommand } from './lib/require-command.ts';

const BASE_BRANCH = 'main';
const VERSION_BRANCH = 'changeset-release/main';
const WORKFLOW = 'release-packages.yml';

/**
 * The GitHub CLI, as the script uses it. Tests use a fake one.
 */
export interface GitHubCli {
  /**
   * Runs `gh` and returns what it prints. Throws when it fails.
   */
  readonly read: (args: readonly string[]) => string;
  /**
   * Runs `gh` with its output in the terminal, and returns its exit code.
   */
  readonly show: (args: readonly string[]) => number;
}

/**
 * Parses the JSON list that `gh` prints.
 *
 * @param text - What `gh` printed.
 * @returns The objects of the list.
 */
function parseList(text: string): Record<string, unknown>[] {
  const value: unknown = JSON.parse(text);
  if (!Array.isArray(value)) {
    throw new TypeError(`GitHub did not answer with a list: ${text}`);
  }
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null,
  );
}

/**
 * Finds the changesets of `main` on GitHub, which are the ones that the
 * workflow reads. The branch and the files of the person do not matter.
 *
 * @param gh - The GitHub CLI.
 * @returns The names of their files.
 */
export function findChangesets(gh: GitHubCli): string[] {
  const files = parseList(
    gh.read([
      'api',
      '--method',
      'GET',
      'repos/{owner}/{repo}/contents/.changeset',
      '--raw-field',
      `ref=${BASE_BRANCH}`,
    ]),
  );
  return files
    .map(({ name }) => name)
    .filter((name) => typeof name === 'string')
    .filter((name) => name.endsWith('.md') && name !== 'README.md');
}

/**
 * Starts the workflow on `main`.
 *
 * @param gh - The GitHub CLI.
 * @returns The ID of the run.
 */
export function startWorkflow(gh: GitHubCli): string {
  const output = gh.read(['workflow', 'run', WORKFLOW, '--ref', BASE_BRANCH]);
  const id = /\/actions\/runs\/(\d+)/u.exec(output)?.[1];
  if (id === undefined) {
    throw new Error(
      `The workflow ${WORKFLOW} started, but gh did not say which run it is. Do not start it again: follow it in the Actions tab on GitHub, and update gh for the next time.`,
    );
  }
  return id;
}

/**
 * Finds the open version pull request. A fork can have a branch with the same
 * name, so it does not count.
 *
 * @param gh - The GitHub CLI.
 * @returns Its address, or `undefined` when there is none.
 */
export function findVersionPullRequest(gh: GitHubCli): string | undefined {
  const pullRequests = parseList(
    gh.read([
      'pr',
      'list',
      '--state',
      'open',
      '--base',
      BASE_BRANCH,
      '--head',
      VERSION_BRANCH,
      '--json',
      'isCrossRepository,url',
    ]),
  );
  const url = pullRequests.find(
    ({ isCrossRepository }) => isCrossRepository === false,
  )?.['url'];
  return typeof url === 'string' ? url : undefined;
}

/**
 * Checks that there is something to release, and starts the release with
 * `--start`.
 *
 * @param args - The arguments of the command line.
 * @param gh - The GitHub CLI.
 */
export function run(args: readonly string[], gh: GitHubCli): void {
  const { values } = parseArgs({
    args: [...args],
    options: { start: { default: false, type: 'boolean' } },
  });

  const changesets = findChangesets(gh);
  if (changesets.length === 0) {
    throw new Error(
      `Nothing to release: ${BASE_BRANCH} has no changesets on GitHub. Merge a pull request with a changeset first.`,
    );
  }
  console.log(`Changesets on ${BASE_BRANCH}:`);
  for (const name of changesets) console.log(`  ${name}`);

  if (!values.start) {
    console.log('Run this script again with --start to start the release.');
    return;
  }

  const id = startWorkflow(gh);
  console.log(`\nStarted run ${id} of ${WORKFLOW}. Waiting until it ends.\n`);
  if (gh.show(['run', 'watch', id, '--compact', '--exit-status']) !== 0) {
    throw new Error(
      `Run ${id} failed, or gh could not follow it. Read it with: gh run view ${id}`,
    );
  }

  const url = findVersionPullRequest(gh);
  if (url === undefined) {
    throw new Error(
      `Run ${id} ended well, but no version pull request is open. Read it with: gh run view ${id} --log`,
    );
  }
  console.log(
    `\nThe version pull request is ready: ${url}\nRead its changelog, then merge it. The merge creates the tag, and npm then waits for an approval.`,
  );
}

/**
 * Runs `gh` in the current folder. It needs no shell: on Windows too, it is a
 * program and not a `.cmd` file.
 *
 * @param args - The arguments for `gh`.
 * @param stdout - Whether to return what it prints, or to show it.
 * @returns The exit code, or 1 when a signal stopped it, and the output.
 */
function callGh(
  args: readonly string[],
  stdout: 'inherit' | 'pipe',
): { output: string; status: number } {
  const result = spawnSync('gh', args, {
    encoding: 'utf8',
    stdio: ['ignore', stdout, 'inherit'],
  });
  if (result.error) {
    throw new Error(`Could not run gh: ${result.error.message}`, {
      cause: result.error,
    });
  }
  // With "inherit" there is no output to read.
  return { output: result.stdout ?? '', status: result.status ?? 1 };
}

/**
 * Runs the script from the command line.
 */
function main(): void {
  requireCommand('gh', {
    reason: 'The script needs it to start the workflow on GitHub.',
    url: 'https://cli.github.com',
  });
  run(process.argv.slice(2), {
    read: (args) => {
      const { output, status } = callGh(args, 'pipe');
      if (status !== 0) {
        throw new Error(
          `"gh ${args.join(' ')}" failed. Read its message above. If you are not signed in, run: gh auth login`,
        );
      }
      return output;
    },
    show: (args) => callGh(args, 'inherit').status,
  });
}

if (import.meta.main) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
