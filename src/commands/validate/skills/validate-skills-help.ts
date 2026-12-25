/**
 * @file The help text of `rites validate skills`.
 */

/**
 * The help text of the `validate skills` command.
 */
export const VALIDATE_SKILLS_HELP: string = [
  'Usage: rites validate skills [path ...] [options]',
  '',
  'Checks every SKILL.md against the Agent Skills specification and the skills standard of Famiglio.',
  'A path is a folder, a file or a glob pattern inside the current folder. The default is skills.',
  'Exits with 1 when a skill is not valid. Changes no files.',
  '',
  'Options:',
  '      --ignore <path>       Skip a path, or what a regular expression matches (repeatable)',
  '      --include-gitignore   Skip what Git ignores too',
  '  -h, --help                Show this help',
  '',
  'Examples:',
  '  rites validate skills',
  '  rites validate skills .agents/skills',
  "  rites validate skills 'packages/*/skills' --ignore drafts",
].join('\n');
