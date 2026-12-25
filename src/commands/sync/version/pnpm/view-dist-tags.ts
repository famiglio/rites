/**
 * @file Asks the registry for the versions of pnpm.
 */

import { spawnSync } from 'cross-spawn';

import type { DistTags } from './dist-tags.js';
import { parseDistTags } from './parse-dist-tags.js';
import { readOnlyPnpmEnv } from './read-only-pnpm-env.js';

/**
 * Asks the registry for the tags of pnpm, using the settings of the current
 * folder.
 *
 * @param env - The environment variables for the pnpm command.
 * @returns Every tag, with its version.
 */
export function viewDistTags(env: NodeJS.ProcessEnv = process.env): DistTags {
  // Ask pnpm, and not the registry, to use the settings of the project.
  const { error, status, stderr, stdout } = spawnSync(
    'pnpm',
    ['view', 'pnpm', 'dist-tags', '--json'],
    { encoding: 'utf8', env: readOnlyPnpmEnv(env), timeout: 30_000 },
  );
  if (error) {
    throw new Error(`Could not run pnpm view: ${error.message}`, {
      cause: error,
    });
  }
  if (status !== 0) {
    // With --json, pnpm prints its errors on stdout.
    throw new Error(`pnpm view failed:\n${`${stderr}${stdout}`.trim()}`);
  }
  return parseDistTags(stdout);
}
