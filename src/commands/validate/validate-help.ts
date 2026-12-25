/**
 * @file The help text of `rites validate`.
 */

/**
 * The help text of the `validate` command.
 */
export const VALIDATE_HELP: string = [
  'Usage: rites validate <command> [options]',
  '',
  'Checks the configuration files, the agent skills and the standards of the project.',
  '',
  'Commands:',
  '  config              Check the configuration files of a tool',
  '  configs             Check every configuration file at once, in parallel',
  '  skill-assets        Check that the skills use the assets of their packages',
  '  skills              Check the agent skills',
  '  standards           Check the standards and the rules that the documents name',
  '',
  'Run "rites validate <command> --help" for the options of a command.',
].join('\n');
