/**
 * @file The help text of `rites sync version`.
 */

/**
 * The help text of the `sync version` command.
 */
export const SYNC_VERSION_HELP: string = [
  'Usage: rites sync version <node|plugin|pnpm> [options]',
  '',
  'Checks or updates the version of Node.js, pnpm or the agent plugin of the project.',
  '',
  'Commands:',
  '  node    Check or update .nvmrc and engines.node in package.json',
  '  plugin  Check or update the version of the agent plugin manifests',
  '  pnpm    Check or update packageManager in package.json',
  '',
  'Run "rites sync version <command> --help" for the options of a command.',
].join('\n');
