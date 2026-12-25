/**
 * @file How to download the validator with `npx`.
 */

import { VALIDATOR_COMMAND } from './validator-command.js';

/**
 * The arguments of `npx` that download and run the validator.
 */
export const NPX_ARGS: readonly string[] = [
  '--yes',
  // The same scripts as for pnpm.
  '--allow-scripts=core-js-pure',
  '--allow-scripts=dtrace-provider',
  '--allow-scripts=protobufjs',
  '--allow-scripts=re2',
  // Days: a harmful release is usually found and removed in its first hours.
  '--min-release-age=1',
  '--package',
  'renovate@latest',
  VALIDATOR_COMMAND,
];
