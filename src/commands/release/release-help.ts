/**
 * @file The help text of `rites release`.
 */

import {
  BASE_BRANCH,
  RELEASE_WORKFLOW,
  WORKFLOWS_FOLDER,
} from './release-names.js';

/**
 * The help text of the `release` command.
 */
export const RELEASE_HELP: string = [
  'Usage: rites release [options]',
  '',
  `Checks that ${BASE_BRANCH} has changesets on GitHub, and a release workflow that you can start.`,
  'With --start, it starts the workflow, waits for it, and shows the version pull request.',
  'It never merges, tags or publishes. It needs the "gh" command: https://cli.github.com',
  '',
  'Options:',
  '      --start           Start the release instead of only checking',
  `      --workflow <file> The release workflow in ${WORKFLOWS_FOLDER} (default: ${RELEASE_WORKFLOW})`,
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites release',
  '  rites release --start',
  '  rites release --start --workflow release-plugin.yml',
].join('\n');
