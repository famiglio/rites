/**
 * @file Decides how to start the CodeRabbit CLI on each system.
 */

import {
  type CommandCall,
  commandCall,
} from '../../../../lib/external-command/command-call.js';
import { CODERABBIT_COMMAND } from './coderabbit-names.js';

/**
 * Prepares the `coderabbit` invocation. Uses direct argument execution on
 * POSIX so validated filesystem paths with spaces, Unicode, or literal
 * backslashes work safely without a shell; keeps `commandCall` shell guards
 * on Windows.
 *
 * @param args - The arguments for `coderabbit`.
 * @param platform - The system that runs the command.
 * @returns The command invocation for `spawnSync`.
 */
export function prepareCoderabbitCall(
  args: readonly string[],
  platform: NodeJS.Platform = process.platform,
): CommandCall {
  return platform === 'win32'
    ? commandCall(CODERABBIT_COMMAND, args, platform)
    : { args: [...args], file: CODERABBIT_COMMAND, shell: false };
}
