/**
 * @file Warns about an old validator.
 */

import { printWarning } from '../../../../output/print-warning.js';
import { readMajor } from './read-major.js';
import { readVersion } from './read-version.js';
import { VALIDATOR_COMMAND } from './validator-command.js';

/**
 * Warns when the installed validator is of an older major than the latest
 * one. Renovate has several releases each day, so a warning for each of them
 * would never go away. Never fails the check.
 */
export function warnIfOutdated(): void {
  // Compare the installed version with the latest one.
  const installed = readVersion(VALIDATOR_COMMAND, ['--version']);
  const latest = readVersion('npm', ['view', 'renovate@latest', 'version']);
  if (installed === undefined || latest === undefined) {
    printWarning('Could not check whether the installed Renovate is outdated.');

    return;
  }
  if (readMajor(installed) < readMajor(latest)) {
    printWarning(
      `The installed Renovate is outdated: ${installed} -> ${latest}. It may refuse newer options. Update the "renovate" package.`,
    );
  }
}
