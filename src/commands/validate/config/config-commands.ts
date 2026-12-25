/**
 * @file The list of the configuration checks. To add one, write it in its own
 * folder, and put it here.
 */

import { runValidateConfigCoderabbit } from './coderabbit/index.js';
import { runValidateConfigLefthook } from './lefthook/index.js';
import { runValidateConfigRenovate } from './renovate/index.js';

/**
 * Runs one configuration check with its arguments.
 */
export type ConfigCommand = (
  args: readonly string[],
) => number | Promise<number>;

/**
 * The configuration checks, by the name of the tool.
 */
export const CONFIG_COMMANDS: ReadonlyMap<string, ConfigCommand> = new Map([
  ['coderabbit', runValidateConfigCoderabbit],
  ['lefthook', runValidateConfigLefthook],
  ['renovate', runValidateConfigRenovate],
]);
