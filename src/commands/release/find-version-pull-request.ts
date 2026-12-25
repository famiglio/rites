/**
 * @file Finds the pull request that the release workflow opens.
 */

import type { GitHubCli } from './github-cli.js';
import { parseList } from './parse-list.js';
import { BASE_BRANCH } from './release-names.js';

const VERSION_BRANCH = 'changeset-release/main';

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

  // Leave out the pull requests that come from a fork.
  const url = pullRequests.find(
    ({ isCrossRepository }) => isCrossRepository === false,
  )?.['url'];
  return typeof url === 'string' ? url : undefined;
}
