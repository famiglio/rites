/**
 * @file The `rites sync version` command: checks or updates the version of
 * Node.js or pnpm that the project in the current folder declares.
 */

import { print, printError } from '../output.js';
import { runSyncVersionNode } from './sync-version-node.js';
import { runSyncVersionPnpm } from './sync-version-pnpm.js';

/**
 * The help text of the `sync version` command.
 */
export const SYNC_VERSION_HELP: string = [
  'Usage: rites sync version <node|pnpm> [options]',
  '',
  'Checks or updates the version of Node.js or pnpm that the project declares.',
  '',
  'Commands:',
  '  node    Check or update .nvmrc and engines.node in package.json',
  '  pnpm    Check or update packageManager in package.json',
  '',
  'Run "rites sync version <command> --help" for the options of a command.',
].join('\n');

/**
 * Runs the `sync version` command with its arguments.
 *
 * @param args - The arguments after `rites sync version`.
 * @returns The exit code.
 */
export async function runSyncVersion(args: readonly string[]): Promise<number> {
  const [command, ...rest] = args;

  if (command === undefined || ['--help', '-h'].includes(command)) {
    print(SYNC_VERSION_HELP);

    return 0;
  }

  if (command === 'node') {
    return runSyncVersionNode(rest);
  }

  if (command === 'pnpm') {
    return runSyncVersionPnpm(rest);
  }

  printError(
    `rites sync version: unknown command "${command}". Run "rites sync version --help".`,
  );

  return 1;
}
