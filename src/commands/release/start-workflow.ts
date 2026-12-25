/**
 * @file Starts the release workflow.
 */

import type { GitHubCli } from './github-cli.js';
import { BASE_BRANCH } from './release-names.js';

/**
 * Starts the workflow on `main`.
 *
 * @param gh - The GitHub CLI.
 * @param workflow - The name of its file.
 * @returns The ID of the run.
 */
export function startWorkflow(gh: GitHubCli, workflow: string): string {
  const output = gh.read(['workflow', 'run', workflow, '--ref', BASE_BRANCH]);

  // gh prints the address of the run, which has its ID.
  const id = /\/actions\/runs\/(\d+)/u.exec(output)?.[1];
  if (id === undefined) {
    throw new Error(
      `The workflow ${workflow} started, but gh did not say which run it is. Do not start it again: follow it in the Actions tab on GitHub, and update gh for the next time.`,
    );
  }
  return id;
}
