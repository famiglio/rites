/**
 * @file The `rites validate standards` command: checks the standards in
 * `standards/` of the current folder against the format that
 * `standards/README.md` describes, and checks that the rules that the documents
 * and the settings of the project name exist. Only reads files: a missing
 * reason or example needs a person, so there is no `--fix`.
 */

import { parseArgs } from 'node:util';

import { print } from '../../../output/print.js';
import { printError } from '../../../output/print-error.js';
import { printHint } from '../../../output/print-hint.js';
import { printSuccess } from '../../../output/print-success.js';
import { INDEX } from './standards-paths.js';
import { validateStandards } from './validate-standards.js';
import { VALIDATE_STANDARDS_HELP } from './validate-standards-help.js';

/**
 * Runs the `validate standards` command with its arguments, and prints the
 * problems.
 *
 * @param args - The arguments after `rites validate standards`.
 * @returns The exit code: 1 when something is not valid.
 */
export function runValidateStandards(args: readonly string[]): number {
  const { values } = parseArgs({
    args: [...args],
    options: { help: { default: false, short: 'h', type: 'boolean' } },
  });
  if (values.help) {
    print(VALIDATE_STANDARDS_HELP);

    return 0;
  }

  // Print each problem with its line, so that an editor can open it.
  const { count, problems } = validateStandards();
  if (problems.length === 0) {
    printSuccess(`Every standard is valid (${count}).`);

    return 0;
  }
  for (const { file, line, message } of problems) {
    printError(`${file}:${line}: ${message}`);
  }
  printHint(
    `\nFound ${problems.length} problems. Fix them as "Write a standard" in ${INDEX} says.`,
  );

  return 1;
}
