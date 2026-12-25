/**
 * @file The steps of `rites release`, with the GitHub CLI as an argument, so
 * that the tests can use a fake one.
 */

import { parseArgs } from 'node:util';

import { print } from '../../output/print.js';
import { printSuccess } from '../../output/print-success.js';
import { checkWorkflow } from './check-workflow.js';
import { findChangesets } from './find-changesets.js';
import { findVersionPullRequest } from './find-version-pull-request.js';
import type { GitHubCli } from './github-cli.js';
import { RELEASE_HELP } from './release-help.js';
import {
  BASE_BRANCH,
  RELEASE_WORKFLOW,
  WORKFLOWS_FOLDER,
} from './release-names.js';
import { startWorkflow } from './start-workflow.js';

/**
 * Checks that there is something to release, and starts the release with
 * `--start`.
 *
 * @param args - The arguments of the command line.
 * @param gh - The GitHub CLI.
 * @returns The exit code.
 */
export function run(args: readonly string[], gh: GitHubCli): number {
  // 1. Read the command line.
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

  // The name goes in an address of GitHub, so it must be only a file name.
  const { workflow } = values;
  if (!/^\w[\w.-]*\.ya?ml$/u.test(workflow)) {
    throw new Error(
      `--workflow must be the name of a file in ${WORKFLOWS_FOLDER}, such as ${RELEASE_WORKFLOW}. Found "${workflow}".`,
    );
  }

  // 2. Check the workflow first, so that a repository without changesets learns about it too.
  checkWorkflow(gh, workflow);

  // 3. Check that there is something to release.
  const changesets = findChangesets(gh);
  if (changesets.length === 0) {
    throw new Error(
      `Nothing to release: ${BASE_BRANCH} has no changesets on GitHub. Merge a pull request with a changeset first.`,
    );
  }
  print(`📜 Changesets on ${BASE_BRANCH}:`);
  for (const name of changesets) print(`  ${name}`);

  // Without --start, the check ends here.
  if (!values.start) {
    printSuccess(
      `${workflow} is ready. Run this command again with --start to start the release.`,
    );

    return 0;
  }

  // 4. Start the workflow, and wait until it ends.
  const id = startWorkflow(gh, workflow);
  print(`\n⏳ Started run ${id} of ${workflow}. Waiting until it ends.\n`);
  if (gh.show(['run', 'watch', id, '--compact', '--exit-status']) !== 0) {
    throw new Error(
      `Run ${id} failed, or gh could not follow it. Read it with: gh run view ${id}`,
    );
  }

  // 5. Show the pull request that the workflow opened.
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
