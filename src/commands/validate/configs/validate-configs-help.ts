/**
 * @file The help text of `rites validate configs`.
 */

/**
 * The help text of the `validate configs` command.
 */
export const VALIDATE_CONFIGS_HELP: string = [
  'Usage: rites validate configs [options]',
  '',
  'Runs every "rites validate config <command>" in parallel.',
  'Exits with 1 when any of them fails.',
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate configs',
].join('\n');
