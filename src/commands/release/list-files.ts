/**
 * @file Lists the files of a folder on GitHub.
 */

import type { GitHubCli } from './github-cli.js';
import { parseList } from './parse-list.js';
import { BASE_BRANCH, CONTENTS_ENDPOINT } from './release-names.js';

/**
 * Lists the files of a folder of `main` on GitHub, which are the ones that the
 * workflow reads. The branch and the files of the person do not matter.
 *
 * @param gh - The GitHub CLI.
 * @param folder - The path of the folder in the repository.
 * @returns The names of the files.
 */
export function listFiles(gh: GitHubCli, folder: string): string[] {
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
