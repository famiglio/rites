/**
 * @file The help text of `rites validate standards`.
 */

import { FOLDER, INDEX } from './standards-paths.js';

/**
 * The help text of the `validate standards` command.
 */
export const VALIDATE_STANDARDS_HELP: string = [
  'Usage: rites validate standards [options]',
  '',
  `Checks every standard in ${FOLDER}/ against the format of ${INDEX}: its summary,`,
  'its sections, and the name, reason and examples of each rule. Checks too that',
  'the links and the rules that the documents and the settings name exist.',
  'Exits with 1 when something is not valid. Changes no files.',
  '',
  'Options:',
  '  -h, --help            Show this help',
  '',
  'Examples:',
  '  rites validate standards',
].join('\n');
