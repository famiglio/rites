/**
 * @file The help text of `rites validate config renovate`.
 */

/**
 * The help text of the `validate config renovate` command.
 */
export const VALIDATE_CONFIG_RENOVATE_HELP: string = [
  'Usage: rites validate config renovate [config file] [options]',
  '',
  'Validates the Renovate configuration of the current folder, or a given file inside it, with "renovate-config-validator --strict".',
  'Without a file, it looks in the places that Renovate documents, such as renovate.json and .github/renovate.json5.',
  'It uses the "renovate-config-validator" command, or downloads it with "pnpm", or with "npx" when pnpm is not installed.',
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate config renovate',
  '  rites validate config renovate default.json',
  '  rites validate config renovate package.json',
].join('\n');
