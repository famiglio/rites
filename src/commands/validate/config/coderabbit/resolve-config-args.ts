/**
 * @file Builds the arguments for the CodeRabbit CLI.
 */

import { resolveConfigFile } from '../../../../lib/resolve-config-file.js';
import { CODERABBIT_FILE } from './coderabbit-names.js';

/**
 * Checks the optional configuration file argument inside the current folder
 * and builds the arguments for `coderabbit`.
 *
 * @param positionals - The positional arguments from the command line.
 * @param platform - The system that runs the command.
 * @returns The arguments to pass to `coderabbit`.
 */
export function resolveConfigArgs(
  positionals: readonly string[],
  platform: NodeJS.Platform = process.platform,
): string[] {
  // Always pass the path: without one, the CLI validates the file in the root
  // of the repository, which is not the checked file in a nested folder.
  return [
    'config',
    'validate',
    resolveConfigFile(positionals, CODERABBIT_FILE, platform),
  ];
}
