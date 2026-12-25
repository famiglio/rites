/**
 * @file How to download the validator with pnpm.
 */

import { VALIDATOR_COMMAND } from './validator-command.js';

/**
 * The arguments of `pnpm` that download and run the validator. pnpm has its
 * own minimum age for the releases.
 */
export const PNPM_ARGS: readonly string[] = [
  // The dependencies of Renovate that need their install scripts, which pnpm
  // and npm block. Without re2, the check of the regular expressions is not
  // accurate. One flag for each: a list with commas is not safe in the shell
  // of Windows.
  '--allow-build=core-js-pure',
  '--allow-build=dtrace-provider',
  '--allow-build=protobufjs',
  '--allow-build=re2',
  'dlx',
  '--package',
  'renovate',
  VALIDATOR_COMMAND,
];
