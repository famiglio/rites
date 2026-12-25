/**
 * @file Finds the version of pnpm that runs in the project.
 */

import { tmpdir } from 'node:os';

import { runChecked } from '../../../../lib/external-command/run-checked.js';
import { parseUserAgent } from './parse-user-agent.js';
import { readOnlyPnpmEnv } from './read-only-pnpm-env.js';

/**
 * Finds the pnpm version that runs this command, without editing the project.
 *
 * @param env - The environment variables to inspect and pass to pnpm.
 * @returns The version, such as `12.29.0`.
 */
export function readRunningVersion(
  env: NodeJS.ProcessEnv = process.env,
): string {
  // pnpm says its version to the scripts that it starts.
  const fromAgent = parseUserAgent(env['npm_config_user_agent']);
  if (fromAgent !== undefined) return fromAgent;

  // Otherwise ask it, outside the project: there it could switch version.
  return runChecked('pnpm', ['--version'], {
    cwd: tmpdir(),
    env: readOnlyPnpmEnv(env),
  }).trim();
}
