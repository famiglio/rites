/**
 * @file Finds what is waiting for a release.
 */

import type { GitHubCli } from './github-cli.js';
import { listFiles } from './list-files.js';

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
