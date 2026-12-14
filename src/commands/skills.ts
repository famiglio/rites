/**
 * @file The `rites skills` command: `rites skills --validate [path ...]`
 * checks the `SKILL.md` files of the given files, folders or glob patterns
 * against the Agent Skills specification, and exits with 1 when one is
 * invalid or none is found. Reads files; writes nothing.
 */

import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { print, printError, printSuccess } from '../output.js';
import {
  collectSkillFiles,
  validateSkillFile,
} from '../skills/validate-skill.js';

/**
 * The help text of the `skills` command.
 */
export const SKILLS_HELP: string = [
  'Usage: rites skills --validate [path ...] [--ignore-pattern <text>]',
  '',
  'Checks each SKILL.md against the Agent Skills specification',
  '(https://agentskills.io/specification): the frontmatter fields, a name',
  'that matches its folder, and a body of at most 500 lines. Exits with 1',
  'when a skill is invalid or no SKILL.md is found.',
  '',
  'A path is a file, a folder or a glob pattern, "." by default. Folders are',
  'searched for SKILL.md files, without node_modules and .git.',
  '',
  'Options:',
  '  --validate               Check the skills',
  '  --ignore-pattern <text>  Skip the files whose path contains the text',
  '  -h, --help               Show this help',
].join('\n');

/**
 * Runs the `skills` command with its arguments.
 *
 * @param args - The arguments after `skills`.
 * @returns The exit code: 0 when every skill is valid, otherwise 1.
 */
export async function runSkills(args: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: {
      validate: { type: 'boolean' },
      'ignore-pattern': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help === true) {
    print(SKILLS_HELP);

    return 0;
  }

  if (values.validate !== true) {
    printError(
      `rites skills: name what to do, such as --validate.\n\n${SKILLS_HELP}`,
    );

    return 1;
  }

  const cwd = process.cwd();
  const ignore = values['ignore-pattern'];
  const targets = positionals.length > 0 ? positionals : ['.'];
  const files = collectSkillFiles(targets, cwd).filter(
    (file) => ignore === undefined || !file.includes(ignore),
  );

  if (files.length === 0) {
    printError(`rites skills: no SKILL.md found in ${targets.join(', ')}.`);

    return 1;
  }

  let invalid = 0;

  for (const file of files) {
    const shown = path.relative(cwd, file) || file;
    const problems = validateSkillFile(file);

    if (problems.length === 0) {
      printSuccess(`OK ${shown}`);
    } else {
      invalid += 1;
      printError(
        [`${shown}:`, ...problems.map((problem) => `  - ${problem}`)].join(
          '\n',
        ),
      );
    }
  }

  if (invalid > 0) {
    printError(
      `\nrites skills: ${invalid} of ${files.length} skills are invalid.`,
    );

    return 1;
  }

  return 0;
}
