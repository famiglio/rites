/**
 * @file The help text of `rites sync version pnpm`.
 */

/**
 * The help text of the `sync version pnpm` command.
 */
export const SYNC_VERSION_PNPM_HELP: string = [
  'Usage: rites sync version pnpm [options]',
  '',
  'Checks packageManager in package.json against the latest pnpm release.',
  'Checks by default and exits with 1 when the version is outdated.',
  'Stays in the same major unless --allow-major allows a newer one.',
  'With --fix, updates packageManager with "pnpm self-update".',
  '',
  'Options:',
  '      --allow-major     Allow a newer major version',
  '      --fix             Update packageManager instead of only checking',
  '      --json            Print the result as JSON, for scripts and other tools',
  '  -h, --help            Show this help',
  '',
  'Exit codes:',
  '  0  No problem, or --fix solved it',
  '  1  The version is outdated or missing',
  '  2  Wrong use, such as an unknown option',
  '  3  The check could not run',
  '',
  'Examples:',
  '  rites sync version pnpm',
  '  rites sync version pnpm --fix',
  '  rites sync version pnpm --fix --allow-major',
  '  rites sync version pnpm --json',
].join('\n');
