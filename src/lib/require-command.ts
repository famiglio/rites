/**
 * @file Checks that the external commands of a command are installed, so that
 * it can stop with a clear message before it does any work. Reads PATH, and
 * PATHEXT on Windows. Never runs the commands.
 */

import { accessSync, constants, statSync } from 'node:fs';
import path from 'node:path';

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
 * Says whether a path is a file that can run.
 *
 * @param file - The path.
 * @returns Whether it can run.
 */
function isExecutable(file: string): boolean {
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    // The file is missing, or this person cannot run it: try the next folder.
    return false;
  }
}

/**
 * Says whether a command is installed.
 *
 * @param command - The name of the command, such as `git`.
 * @param env - The environment variables to read.
 * @returns Whether a folder of PATH has it.
 */
export function hasCommand(
  command: string,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const folders = (env['PATH'] ?? '').split(path.delimiter).filter(Boolean);
  // Only Windows sets PATHEXT: there, `git` is a file such as `git.exe`.
  const extensions = ['', ...(env['PATHEXT'] ?? '').split(';').filter(Boolean)];
  return folders.some((folder) =>
    extensions.some((extension) =>
      isExecutable(path.join(folder, command + extension)),
    ),
  );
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
