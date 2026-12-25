/**
 * @file The help text of `rites validate config coderabbit`.
 */

import {
  CODERABBIT_COMMAND,
  CODERABBIT_FILE,
  CODERABBIT_URL,
} from './coderabbit-names.js';

/**
 * The help text of the `validate config coderabbit` command.
 */
export const VALIDATE_CONFIG_CODERABBIT_HELP: string = [
  'Usage: rites validate config coderabbit [config file] [options]',
  '',
  `Validates ${CODERABBIT_FILE} in the current folder, or a given configuration file inside it, with the CodeRabbit CLI.`,
  `It needs the "${CODERABBIT_COMMAND}" command: ${CODERABBIT_URL}`,
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate config coderabbit',
  '  rites validate config coderabbit .coderabbit.yaml',
  '  rites validate config coderabbit config/coderabbit.yml',
].join('\n');
