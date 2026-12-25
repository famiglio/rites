/**
 * @file The help text of `rites validate config`.
 */

/**
 * The help text of the `validate config` command.
 */
export const VALIDATE_CONFIG_HELP: string = [
  'Usage: rites validate config <command> [options]',
  '',
  'Checks the configuration files of the project with their tools.',
  '',
  'Commands:',
  '  coderabbit          Check the CodeRabbit configuration',
  '  lefthook            Check the Lefthook configuration',
  '  renovate            Check the Renovate configuration',
  '',
  'Run "rites validate config <command> --help" for the options of a command.',
].join('\n');
