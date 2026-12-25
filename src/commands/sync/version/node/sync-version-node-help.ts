/**
 * @file The help text of `rites sync version node`.
 */

/**
 * The help text of the `sync version node` command.
 */
export const SYNC_VERSION_NODE_HELP: string = [
  'Usage: rites sync version node [options]',
  '',
  'Checks .nvmrc and engines.node in package.json against the latest Node.js release.',
  'Checks by default and exits with 1 when a version is outdated.',
  'Stays in the same major unless --allow-major allows a newer one.',
  'With --fix, updates or creates both files.',
  '',
  'Options:',
  '      --lts             Accept only LTS releases',
  '      --allow-major     Allow a newer major version',
  '      --fix             Update .nvmrc and package.json instead of only checking',
  '      --json            Print the result as JSON, for scripts and other tools',
  '  -h, --help            Show this help',
  '',
  'Exit codes:',
  '  0  No problem, or --fix solved it',
  '  1  A version is outdated, missing or different',
  '  2  Wrong use, such as an unknown option',
  '  3  The check could not run',
  '',
  'Examples:',
  '  rites sync version node',
  '  rites sync version node --lts',
  '  rites sync version node --lts --fix',
  '  rites sync version node --lts --json',
].join('\n');
