/**
 * @file The help text of `rites`.
 */

import type { PackageInfo } from './read-package-info.js';

/**
 * Builds the help text of the command.
 *
 * @param info - The package information.
 * @returns The usage, the options, the version and the description.
 */
export function helpText(info: PackageInfo): string {
  return [
    `rites ${info.version}`,
    '',
    info.description,
    '',
    'Usage: rites [options] <command>',
    '',
    'Commands:',
    '  release             Check that a release can start on GitHub, or start it',
    '  sync                Sync files or folders into target folders, as a rite',
    '  validate            Check the configuration files, skills and standards of the project',
    '',
    'Options:',
    '  -h, --help          Show this help',
    '  -v, --version       Show the version',
    '',
    'Run "rites <command> --help" for the options of a command.',
  ].join('\n');
}
