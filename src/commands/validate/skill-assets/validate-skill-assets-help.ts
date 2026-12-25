/**
 * @file The help text of `rites validate skill-assets`.
 */

/**
 * The help text of the `validate skill-assets` command.
 */
export const VALIDATE_SKILL_ASSETS_HELP: string = [
  'Usage: rites validate skill-assets [path ...] [options]',
  '',
  'Checks that the skill of each package uses the files that the package publishes in assets/.',
  'A path is the folder of a package or a glob pattern inside the current folder.',
  'The default is packages/*, or the current folder when there is no packages/.',
  'Exits with 1 when a skill and its package disagree. Changes no files.',
  '',
  'Options:',
  '  -h, --help                Show this help',
  '',
  'Examples:',
  '  rites validate skill-assets',
  '  rites validate skill-assets packages/theme',
  "  rites validate skill-assets 'tools/*'",
].join('\n');
