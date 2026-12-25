/**
 * @file Checks the release workflow before anything starts.
 */

import { findStartProblem } from './find-start-problem.js';
import type { GitHubCli } from './github-cli.js';
import { listFiles } from './list-files.js';
import {
  BASE_BRANCH,
  CONTENTS_ENDPOINT,
  WORKFLOWS_FOLDER,
} from './release-names.js';

/**
 * Stops the command when `main` does not have the workflow, or when a person
 * cannot start it.
 *
 * @param gh - The GitHub CLI.
 * @param workflow - The name of its file.
 */
export function checkWorkflow(gh: GitHubCli, workflow: string): void {
  // The workflow must be on GitHub, and not only on this computer.
  if (!listFiles(gh, WORKFLOWS_FOLDER).includes(workflow)) {
    throw new Error(
      `${BASE_BRANCH} has no ${WORKFLOWS_FOLDER}/${workflow} on GitHub. If the release workflow has another name, pass it with --workflow.`,
    );
  }

  // Read its text, to see if a person can start it.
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
