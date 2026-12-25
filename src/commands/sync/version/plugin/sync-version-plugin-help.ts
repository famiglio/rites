/**
 * @file The help text of `rites sync version plugin`.
 */

import { MANIFESTS } from './manifests.js';

/**
 * The help text of the `sync version plugin` command.
 */
export const SYNC_VERSION_PLUGIN_HELP: string = [
  'Usage: rites sync version plugin [options]',
  '',
  'Checks that every agent plugin manifest has the version of package.json:',
  `  ${MANIFESTS.join(', ')}`,
  'Checks by default and exits with 1 when a manifest has another version.',
  'With --fix, writes the version in the manifests that exist.',
  '',
  'Options:',
  '      --fix             Update the manifests instead of only checking',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites sync version plugin',
  '  rites sync version plugin --fix',
].join('\n');
