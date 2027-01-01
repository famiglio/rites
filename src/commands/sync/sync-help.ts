/**
 * @file The help text of `rites sync`.
 */

/**
 * The help text of the `sync` command.
 */
export const SYNC_HELP: string = [
  'Usage: rites sync --origin <source>... --dest <folder>...',
  '',
  'Copies each source file or folder into each target folder.',
  'Sources and targets are paths or glob patterns, relative to the current folder.',
  'A source npm:<package>/<path> is a path or glob pattern inside an installed package.',
  'A target folder that does not exist is created; a target pattern matches folders only.',
  'Each option accepts several patterns separated by commas.',
  '',
  'Options:',
  '  -o, --origin <source>  A source file, folder, glob pattern or npm: path (repeatable)',
  '  -d, --dest <folder>    A target folder or glob pattern (repeatable)',
  '  --dry-run              Show which files it would create or replace, and copy nothing',
  '  -h, --help             Show this help',
  '',
  'Commands:',
  '  version                Check or update the Node.js, pnpm or plugin version',
  '',
  'Examples:',
  "  rites sync --origin LICENSE --dest 'packages/*'",
  "  rites sync --origin LICENSE --dest 'packages/*' --dry-run",
  '  rites sync -o .gitattributes,.gitignore -d .,packages/**',
  '  rites sync -o npm:@famiglio/eslint-plugin/package.json -d tmp/',
  '  rites sync version node --lts',
  '  rites sync version pnpm --fix',
].join('\n');
