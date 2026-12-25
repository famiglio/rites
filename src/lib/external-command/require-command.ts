/**
 * @file Checks that the external commands of a command are installed, so that
 * it can stop with a clear message before it does any work.
 */

import { hasCommand } from './has-command.js';

/**
 * What to tell people when a command is missing.
 */
export interface CommandHelp {
  /**
   * Why the command needs it, as a sentence.
   */
  readonly reason: string;
  /**
   * The page that says how to install it.
   */
  readonly url: string;
}

/**
 * Stops the command when an external command is not installed.
 *
 * @param command - The name of the command, such as `git`.
 * @param help - What to tell people when it is missing.
 * @param env - The environment variables to read.
 */
export function requireCommand(
  command: string,
  help: CommandHelp,
  env: NodeJS.ProcessEnv = process.env,
): void {
  if (hasCommand(command, env)) return;
  throw new Error(
    `The command "${command}" is not installed, or is not in PATH. ${help.reason}\nSummon it into your PATH, then cast this rite again: ${help.url}`,
  );
}
