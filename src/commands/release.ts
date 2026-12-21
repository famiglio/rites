/**
 * @file The `rites release` command: checks that `main` has changesets on
 * GitHub, and a release workflow that a person can start. With `--start`, it
 * starts the workflow, waits for it, and shows the version pull request. Uses
 * the GitHub CLI, and changes no files. The version, the merge, the tag and
 * the publish are not its work: the workflows and a person do them.
 */

import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

import { parse } from 'yaml';

import { requireCommand } from '../lib/require-command.js';
import { print, printSuccess } from '../output.js';

const BASE_BRANCH = 'main';
const VERSION_BRANCH = 'changeset-release/main';
const WORKFLOWS_FOLDER = '.github/workflows';
// gh writes the owner and the name of the repository in the braces.
const CONTENTS_ENDPOINT = 'repos/{owner}/{repo}/contents';

/**
 * The release workflow of a repository that follows the convention.
 */
export const RELEASE_WORKFLOW = 'release-packages.yml';

/**
 * The help text of the `release` command.
 */
export const RELEASE_HELP: string = [
  'Usage: rites release [options]',
  '',
  `Checks that ${BASE_BRANCH} has changesets on GitHub, and a release workflow that you can start.`,
  'With --start, it starts the workflow, waits for it, and shows the version pull request.',
  'It never merges, tags or publishes. It needs the "gh" command: https://cli.github.com',
  '',
  'Options:',
  '      --start           Start the release instead of only checking',
  `      --workflow <file> The release workflow in ${WORKFLOWS_FOLDER} (default: ${RELEASE_WORKFLOW})`,
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites release',
  '  rites release --start',
  '  rites release --start --workflow release-plugin.yml',
].join('\n');

/**
 * The GitHub CLI, as the command uses it. Tests use a fake one.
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
 * Says whether a value is an object with fields.
 *
 * @param value - Any value.
 * @returns Whether it is an object, and not a list or `null`.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
  return value.filter((item) => isRecord(item));
}

/**
 * Lists the files of a folder of `main` on GitHub, which are the ones that the
 * workflow reads. The branch and the files of the person do not matter.
 *
 * @param gh - The GitHub CLI.
 * @param folder - The path of the folder in the repository.
 * @returns The names of the files.
 */
function listFiles(gh: GitHubCli, folder: string): string[] {
  return parseList(
    gh.read([
      'api',
      '--method',
      'GET',
      `${CONTENTS_ENDPOINT}/${folder}`,
      '--raw-field',
      `ref=${BASE_BRANCH}`,
    ]),
  )
    .map(({ name }) => name)
    .filter((name) => typeof name === 'string');
}

/**
 * Finds the changesets of `main` on GitHub.
 *
 * @param gh - The GitHub CLI.
 * @returns The names of their files.
 */
export function findChangesets(gh: GitHubCli): string[] {
  return listFiles(gh, '.changeset').filter(
    (name) => name.endsWith('.md') && name !== 'README.md',
  );
}

/**
 * Finds why a person could not start a workflow without inputs.
 *
 * @param content - The YAML of the workflow.
 * @returns What is wrong, or `undefined` when it can start.
 */
export function findStartProblem(content: string): string | undefined {
  const workflow: unknown = parse(content);
  const events = isRecord(workflow) ? workflow['on'] : undefined;
  // GitHub accepts one name, a list of names, or an object with the options.
  if (events === 'workflow_dispatch') return undefined;
  if (Array.isArray(events) && events.includes('workflow_dispatch')) {
    return undefined;
  }
  if (!isRecord(events) || !('workflow_dispatch' in events)) {
    return 'it has no "workflow_dispatch" trigger, so nobody can start it. Add it under "on"';
  }

  const dispatch = events['workflow_dispatch'];
  const inputs = isRecord(dispatch) ? dispatch['inputs'] : undefined;
  const required = Object.entries(isRecord(inputs) ? inputs : {})
    .filter(
      ([, input]) =>
        isRecord(input) && input['required'] === true && !('default' in input),
    )
    .map(([name]) => name);
  return required.length === 0
    ? undefined
    : `it needs the inputs ${required.join(', ')}, which this command does not have. Give each one a default`;
}

/**
 * Stops the command when `main` does not have the workflow, or when a person
 * cannot start it.
 *
 * @param gh - The GitHub CLI.
 * @param workflow - The name of its file.
 */
function checkWorkflow(gh: GitHubCli, workflow: string): void {
  if (!listFiles(gh, WORKFLOWS_FOLDER).includes(workflow)) {
    throw new Error(
      `${BASE_BRANCH} has no ${WORKFLOWS_FOLDER}/${workflow} on GitHub. If the release workflow has another name, pass it with --workflow.`,
    );
  }
  const problem = findStartProblem(
    gh.read([
      'api',
      '--method',
      'GET',
      `${CONTENTS_ENDPOINT}/${WORKFLOWS_FOLDER}/${workflow}`,
      '--raw-field',
      `ref=${BASE_BRANCH}`,
      '--header',
      'Accept: application/vnd.github.raw+json',
    ]),
  );
  if (problem !== undefined) {
    throw new Error(`Cannot start ${workflow}: ${problem}.`);
  }
}

/**
 * Starts the workflow on `main`.
 *
 * @param gh - The GitHub CLI.
 * @param workflow - The name of its file.
 * @returns The ID of the run.
 */
function startWorkflow(gh: GitHubCli, workflow: string): string {
  const output = gh.read(['workflow', 'run', workflow, '--ref', BASE_BRANCH]);
  const id = /\/actions\/runs\/(\d+)/u.exec(output)?.[1];
  if (id === undefined) {
    throw new Error(
      `The workflow ${workflow} started, but gh did not say which run it is. Do not start it again: follow it in the Actions tab on GitHub, and update gh for the next time.`,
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
function findVersionPullRequest(gh: GitHubCli): string | undefined {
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
 * @returns The exit code.
 */
export function run(args: readonly string[], gh: GitHubCli): number {
  const { values } = parseArgs({
    args: [...args],
    options: {
      help: { default: false, short: 'h', type: 'boolean' },
      start: { default: false, type: 'boolean' },
      workflow: { default: RELEASE_WORKFLOW, type: 'string' },
    },
  });
  if (values.help) {
    print(RELEASE_HELP);

    return 0;
  }

  const { workflow } = values;
  if (!/^\w[\w.-]*\.ya?ml$/u.test(workflow)) {
    throw new Error(
      `--workflow must be the name of a file in ${WORKFLOWS_FOLDER}, such as ${RELEASE_WORKFLOW}. Found "${workflow}".`,
    );
  }

  // First, so that a repository without changesets learns about it too.
  checkWorkflow(gh, workflow);
  const changesets = findChangesets(gh);
  if (changesets.length === 0) {
    throw new Error(
      `Nothing to release: ${BASE_BRANCH} has no changesets on GitHub. Merge a pull request with a changeset first.`,
    );
  }
  print(`Changesets on ${BASE_BRANCH}:`);
  for (const name of changesets) print(`  ${name}`);

  if (!values.start) {
    printSuccess(
      `${workflow} is ready. Run this command again with --start to start the release.`,
    );

    return 0;
  }

  const id = startWorkflow(gh, workflow);
  print(`\nStarted run ${id} of ${workflow}. Waiting until it ends.\n`);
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
  printSuccess(
    `\nThe version pull request is ready: ${url}\nRead its changelog, then merge it. The merge makes the release.`,
  );

  return 0;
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
 * Runs the `release` command with its arguments.
 *
 * @param args - The arguments after `rites release`.
 * @returns The exit code.
 */
export function runRelease(args: readonly string[]): number {
  if (!args.includes('--help') && !args.includes('-h')) {
    requireCommand('gh', {
      reason: 'The rite needs it to read and start the release on GitHub.',
      url: 'https://cli.github.com',
    });
  }

  return run(args, {
    read: (ghArgs) => {
      const { output, status } = callGh(ghArgs, 'pipe');
      if (status !== 0) {
        throw new Error(
          `"gh ${ghArgs.join(' ')}" failed. Read its message above. If you are not signed in, run: gh auth login`,
        );
      }
      return output;
    },
    show: (ghArgs) => callGh(ghArgs, 'inherit').status,
  });
}
