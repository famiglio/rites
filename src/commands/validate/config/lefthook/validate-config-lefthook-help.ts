/**
 * @file The help text of `rites validate config lefthook`.
 */

/**
 * The help text of the `validate config lefthook` command.
 */
export const VALIDATE_CONFIG_LEFTHOOK_HELP: string = [
  'Usage: rites validate config lefthook [options]',
  '',
  'Checks the Lefthook configuration with "lefthook validate".',
  'Exits with 1 when the configuration is not valid.',
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate config lefthook',
].join('\n');
