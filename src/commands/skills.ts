/**
 * @file The `rites skills` command: `rites skills --validate [path ...]`
 * checks the `SKILL.md` files of the given files, folders or glob patterns
 * against the Agent Skills specification, and their links and references,
 * prints each problem as `file:line message`, and exits with 1 when a skill
 * is invalid or none is found. Reads files; writes nothing.
 */

import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { print, printError, printSuccess } from '../output.js';
import type { FileProblem } from '../skills/check-links.js';
import type { Standards } from '../skills/famiglio-rules.js';
import {
  checkStandardSkills,
  readStandards,
} from '../skills/famiglio-rules.js';
import { checkSkillFile, collectSkillFiles } from '../skills/validate-skill.js';

/**
 * The help text of the `skills` command.
 */
export const SKILLS_HELP: string = [
  'Usage: rites skills --validate [path ...] [options]',
  '',
  'Checks each SKILL.md against the Agent Skills specification',
  '(https://agentskills.io/specification): the frontmatter fields, a name',
  'that matches its folder, and a body of at most 500 lines. Also checks',
  'that relative links point to files that exist, in SKILL.md and in the',
  'Markdown files it links, but not in templates (*template*.md), and that',
  'each file of references/ is linked from SKILL.md. Prints each problem as',
  '"file:line message", and exits with 1 when a skill is invalid or no',
  'SKILL.md is found.',
  '',
  'A path is a file, a folder or a glob pattern, "." by default. Folders are',
  'searched for SKILL.md files, without node_modules and .git.',
  '',
  'With --standards, also checks the Famiglio rules: a description that',
  'says "Use when", a "#" title, "## Steps", "## References" when there is a',
  'references/ folder, a metadata.standard whose standard lists the skill',
  'back, the requirement block of that standard, and the requirement IDs',
  'that the skill and the files it links cite.',
  '',
  'Options:',
  '  --validate               Check the skills',
  '  --ignore-pattern <text>  Skip the files whose path contains the text',
  '  --standards <folder>     Check the Famiglio rules against the standards',
  '                           of the folder',
  '  --license <id>           Require this license in every skill',
  '  --author <name>          Require this metadata.author in every skill',
  '  -h, --help               Show this help',
].join('\n');

/**
 * Writes a path for the output: relative to the current folder when it is
 * inside it.
 *
 * @param cwd - The current folder.
 * @param file - The absolute path.
 * @returns The path to print.
 */
function shownPath(cwd: string, file: string): string {
  const relative = path.relative(cwd, file);

  return relative === '' || relative.startsWith('..') ? file : relative;
}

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
      standards: { type: 'string' },
      license: { type: 'string' },
      author: { type: 'string' },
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
  const standards: Standards | undefined =
    values.standards === undefined
      ? undefined
      : readStandards(path.resolve(cwd, values.standards));
  const files = collectSkillFiles(targets, cwd).filter(
    (file) => ignore === undefined || !file.includes(ignore),
  );

  if (files.length === 0) {
    printError(`rites skills: no SKILL.md found in ${targets.join(', ')}.`);

    return 1;
  }

  const format = (problems: readonly FileProblem[]): string =>
    problems
      .map(
        (problem) =>
          `${shownPath(cwd, problem.file)}:${problem.line} ${problem.message}`,
      )
      .join('\n');
  const options = {
    checked: new Set<string>(),
    ...(standards !== undefined && { standards }),
    ...(values.license !== undefined && { license: values.license }),
    ...(values.author !== undefined && { author: values.author }),
  };
  let invalid = 0;
  let total = 0;

  for (const file of files) {
    const problems = checkSkillFile(file, options);

    if (problems.length === 0) {
      printSuccess(`OK ${shownPath(cwd, file)}`);
    } else {
      invalid += 1;
      total += problems.length;
      printError(format(problems));
    }
  }

  const standardProblems =
    standards === undefined ? [] : checkStandardSkills(standards, files);

  if (standardProblems.length > 0) {
    total += standardProblems.length;
    printError(format(standardProblems));
  }

  if (total > 0) {
    printError(
      `\nrites skills: ${total} problems, in ${invalid} of ${files.length} skills${standardProblems.length > 0 ? ' and in the standards' : ''}.`,
    );

    return 1;
  }

  return 0;
}
