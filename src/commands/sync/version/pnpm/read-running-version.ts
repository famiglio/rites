/**
 * @file Finds the version of pnpm that runs in the project.
 */

import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';

import { commandCall } from '../../../../lib/external-command/command-call.js';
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
  const { args, file, shell } = commandCall('pnpm', ['--version']);
  return execFileSync(file, args, {
    cwd: tmpdir(),
    encoding: 'utf8',
    env: readOnlyPnpmEnv(env),
    shell,
  }).trim();
}
