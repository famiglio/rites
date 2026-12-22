/**
 * @file The `rites validate standards` command: checks the standards in
 * `standards/` of the current folder against the format that
 * `standards/README.md` describes, and checks that the rules that the
 * documents and the settings of the project name exist. Only reads files: a
 * missing reason or example needs a person, so there is no `--fix`.
 */

import { existsSync, globSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { parseDocument } from 'yaml';

import { readInsideCwd } from '../lib/safe-path.js';
import { print, printError, printSuccess } from '../output.js';

const FOLDER = 'standards';
const INDEX = `${FOLDER}/README.md`;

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

/**
 * Something to correct.
 */
export interface Problem {
  /**
   * The path of the file, relative to the current folder, with `/`.
   */
  readonly file: string;
  readonly line: number;
  /**
   * What is wrong, and what to write instead.
   */
  readonly message: string;
}

/**
 * A heading of a Markdown file.
 */
interface Heading {
  readonly level: number;
  readonly line: number;
  readonly text: string;
}

/**
 * A Markdown file, ready to check.
 */
interface Page {
  readonly file: string;
  readonly headings: readonly Heading[];
  /**
   * The lines of the file. Those of the code blocks are empty, because an
   * example can contain anything.
   */
  readonly lines: readonly string[];
  readonly text: string;
}

/**
 * Reads a Markdown file inside the current folder.
 *
 * @param file - The path of the file, relative to the current folder.
 * @returns The page, without its code blocks.
 */
function readPage(file: string): Page {
  const text = readInsideCwd(file).replaceAll('\r\n', '\n');
  const lines = text
    .replaceAll(
      /^ *(?<fence>`{3,}|~{3,}).*\n(?:.*\n)*? *\k<fence>[`~]*[\t ]*$/gmu,
      (block) => block.replaceAll(/[^\n]/gu, ''),
    )
    .split('\n');
  const headings: Heading[] = [];
  for (const [index, line] of lines.entries()) {
    const groups = /^(?<marks>#+) +(?<title>.+)$/u.exec(line)?.groups;
    if (groups === undefined) continue;
    const { marks = '', title = '' } = groups;
    headings.push({ level: marks.length, line: index + 1, text: title.trim() });
  }
  return { file, headings, lines, text };
}

/**
 * Gives the anchor that GitHub makes for a heading.
 *
 * @param heading - What the heading says, with its backticks.
 * @returns The part of the link after `#`.
 */
function toAnchor(heading: string): string {
  return heading
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s_-]/gu, '')
    .replaceAll(/\s/gu, '-');
}

/**
 * Reads the summary of a standard.
 *
 * @param page - The standard.
 * @returns The summary, or `undefined` when it is missing or not valid.
 */
function readSummary(page: Page): string | undefined {
  const frontmatter = /^---\n(?<yaml>[\s\S]*?)\n---\n/u.exec(page.text)?.groups;
  const document = parseDocument(frontmatter?.['yaml'] ?? '');
  if (document.errors.length > 0) return undefined;
  // The type of the value stays unknown until the check below.
  const fields = document.toJS() as { summary?: unknown } | null;
  const summary = fields?.summary;
  return typeof summary === 'string' && summary.trim() !== ''
    ? summary.trim()
    : undefined;
}

/**
 * Reads the tables of the index.
 *
 * @param page - `standards/README.md`, already read.
 * @returns The summary of each standard, by the name of its file.
 */
function readIndex(page: Page): Map<string, { line: number; summary: string }> {
  return new Map(
    page.lines.flatMap((line, index) => {
      const { file, summary } =
        /^\| *\[[^\]]+\]\((?<file>[^)#/]+\.md)\) *\| *(?<summary>.*?) *\|$/u.exec(
          line,
        )?.groups ?? {};
      return file === undefined || summary === undefined
        ? []
        : [[file, { line: index + 1, summary }] as const];
    }),
  );
}

/**
 * Checks the parts of a standard, and their order.
 *
 * @param page - The standard.
 * @returns The problems.
 */
function checkSections(page: Page): Problem[] {
  const { file, headings, lines } = page;
  const [title] = headings;
  if (
    title?.level !== 1 ||
    headings.filter(({ level }) => level === 1).length > 1
  ) {
    return [
      {
        file,
        line: title?.line ?? 1,
        message: 'Start with one title, such as "# Scripts".',
      },
    ];
  }

  const sections = headings.filter(({ level }) => level === 2);
  const names = sections.map(({ text }) => text).join(', ');
  if (names !== 'Rules' && names !== 'Rules, Exceptions') {
    return [
      {
        file,
        line: sections[0]?.line ?? title.line,
        message: `The sections must be "Rules", and then "Exceptions" if there are any, not "${names}".`,
      },
    ];
  }

  const introduction = lines.slice(title.line, (sections[0]?.line ?? 1) - 1);
  return introduction.some((line) => line.trim() !== '')
    ? []
    : [
        {
          file,
          line: title.line,
          message:
            'Write an introduction after the title: what we do, and why.',
        },
      ];
}

/**
 * Checks the text of one rule.
 *
 * @param lines - Its lines, after the heading.
 * @returns What is wrong.
 */
function checkRuleText(lines: readonly string[]): string[] {
  const messages: string[] = [];
  const text = lines.join('\n');
  if (!/\*\*must(?: not)?\*\*/u.test(text)) {
    messages.push('Say what the rule asks with **must** or **must not**.');
  }
  if (/\*\*(?:may|should)(?: not)?\*\*/u.test(text)) {
    messages.push('Use only **must** and **must not**. Leave advice out.');
  }

  const parts = [
    { name: '"**Why:**" and the reason', pattern: /^\*\*Why:\*\* \S/u },
    { name: 'a good example, after "Good:"', pattern: /^Good\b.*:/u },
    { name: 'a bad example, after "Bad:"', pattern: /^Bad\b.*:/u },
  ].map(({ name, pattern }) => ({
    index: lines.findIndex((line) => pattern.test(line)),
    name,
  }));
  const missing = parts.filter(({ index }) => index === -1);
  for (const { name } of missing) messages.push(`Add ${name}.`);
  const isSorted = parts.every(
    ({ index }, position) => index >= (parts[position - 1]?.index ?? -1),
  );
  if (!isSorted && missing.length === 0) {
    messages.push(
      'Put the reason first, then the good example, then the bad one.',
    );
  }
  return messages;
}

/**
 * Checks the rules of a standard.
 *
 * @param page - The standard.
 * @returns The problems.
 */
function checkRules(page: Page): Problem[] {
  const { file, headings, lines } = page;
  const start = headings.find(
    ({ level, text }) => level === 2 && text === 'Rules',
  );
  if (start === undefined) return [];
  const end = headings.find(
    ({ level, line }) => level <= 2 && line > start.line,
  );
  const rules = headings.filter(
    ({ level, line }) =>
      level === 3 && line > start.line && line < (end?.line ?? Infinity),
  );
  if (rules.length === 0) {
    return [{ file, line: start.line, message: 'Write at least one rule.' }];
  }

  const seen = new Set<string>();
  return rules.flatMap(({ line, text }, position) => {
    const messages: string[] = [];
    if (!/^`[\da-z]+(?:-[\da-z]+){1,3}`$/u.test(text)) {
      messages.push(
        `The name ${text} must have two to four lowercase words with "-" between them, inside backticks, such as \`short-lines\`.`,
      );
    }
    if (seen.has(text)) messages.push(`The name ${text} is used twice.`);
    seen.add(text);
    const next = rules[position + 1]?.line ?? end?.line ?? lines.length + 1;
    messages.push(...checkRuleText(lines.slice(line, next - 1)));
    return messages.map((message) => ({
      file,
      line,
      message: `${text}: ${message}`,
    }));
  });
}

/**
 * Checks the summary of a standard, and its row in the index.
 *
 * @param page - The standard.
 * @param index - The rows of the index.
 * @returns The problems.
 */
function checkSummary(
  page: Page,
  index: ReturnType<typeof readIndex>,
): Problem[] {
  const { file } = page;
  const summary = readSummary(page);
  if (summary === undefined) {
    return [
      {
        file,
        line: 1,
        message:
          'Start the file with a frontmatter that has a "summary" of one sentence.',
      },
    ];
  }
  const row = index.get(path.posix.basename(file));
  if (row === undefined) {
    return [
      {
        file,
        line: 1,
        message: `Add the standard to one of the tables of ${INDEX}.`,
      },
    ];
  }
  return row.summary === summary
    ? []
    : [
        {
          file: INDEX,
          line: row.line,
          message: `The summary must be the same as in ${file}: "${summary}"`,
        },
      ];
}

/**
 * Says whether a standard has a rule.
 *
 * @param standard - The page of the standard.
 * @param rule - The name of the rule, without backticks.
 * @returns Whether a heading has that name.
 */
function hasRule(standard: Page, rule: string): boolean {
  return standard.headings.some(({ text }) => text === `\`${rule}\``);
}

/**
 * Checks the rules that the exceptions of a standard name. There, a rule of
 * the same standard has only its name, without the standard.
 *
 * @param page - The standard.
 * @returns The problems.
 */
function checkExceptions(page: Page): Problem[] {
  const { file, headings, lines } = page;
  const start = headings.find(
    ({ level, text }) => level === 2 && text === 'Exceptions',
  );
  if (start === undefined) return [];
  return lines.slice(start.line).flatMap((line, index) =>
    Array.from(
      line.matchAll(/`(?<rule>[\da-z]+(?:-[\da-z]+){1,3})`/gu),
      ({ groups }) => groups?.['rule'] ?? '',
    )
      .filter((rule) => !hasRule(page, rule))
      .map((rule) => ({
        file,
        line: start.line + index + 1,
        message: `The standard has no rule with the name \`${rule}\`.`,
      })),
  );
}

/**
 * Checks the standards and the rules that a page names.
 *
 * @param page - A document of the project, or a file with settings.
 * @param standards - The pages of the standards folder, by path.
 * @returns The problems.
 */
function checkReferences(
  page: Page,
  standards: ReadonlyMap<string, Page>,
): Problem[] {
  const { file, lines } = page;
  const hasAnchor = (target: string, anchor: string): boolean =>
    standards
      .get(target)
      ?.headings.some(({ text }) => toAnchor(text) === anchor) ?? false;

  return lines.flatMap((line, index) => {
    const messages: string[] = [];
    // The title after the target can be in "", '' or ().
    for (const { groups } of line.matchAll(
      /\]\((?<target>[^\s#)]*)(?:#(?<anchor>[^\s)]+))?(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/gu,
    )) {
      const anchor = groups?.['anchor'];
      const target = groups?.['target'] ?? '';
      const isUrl = /^(?:[a-z][\d+.a-z-]*:|\/\/)/iu.test(target);
      if (isUrl) continue;
      const linked =
        target === ''
          ? file
          : path.posix.join(path.posix.dirname(file), target);
      if (!linked.startsWith(`${FOLDER}/`) || !linked.endsWith('.md')) continue;
      if (!standards.has(linked)) {
        messages.push(`The link leads to ${linked}, which does not exist.`);
      } else if (anchor !== undefined && !hasAnchor(linked, anchor)) {
        messages.push(
          `The link leads to #${anchor}, which ${linked} does not have.`,
        );
      }
    }
    for (const { groups } of line.matchAll(
      /`(?<standard>[\da-z-]+)\/(?<rule>[\da-z-]+)`/gu,
    )) {
      const rule = groups?.['rule'] ?? '';
      const standard = groups?.['standard'] ?? '';
      const target = `${FOLDER}/${standard}.md`;
      // `skills/plan-work` can be the path of a folder, and not a rule.
      const isPath = existsSync(path.join(standard, rule));
      const page = standards.get(target);
      if (isPath || page === undefined || hasRule(page, rule)) continue;
      messages.push(`${target} has no rule with the name \`${rule}\`.`);
    }
    return messages.map((message) => ({ file, line: index + 1, message }));
  });
}

/**
 * Validates the standards in the current folder, and what refers to them.
 *
 * @returns How many standards there are, and the problems, sorted by file.
 */
export function validateStandards(): {
  count: number;
  problems: Problem[];
} {
  if (!existsSync(INDEX)) {
    throw new Error(`${INDEX} does not exist in the current folder.`);
  }
  const folder = readdirSync(FOLDER)
    .filter((name) => name.endsWith('.md'))
    .map((name) => readPage(`${FOLDER}/${name}`));
  const pages = new Map(folder.map((page) => [page.file, page] as const));
  const index = readIndex(readPage(INDEX));
  const standards = folder.filter(({ file }) => file !== INDEX);

  const problems = standards.flatMap((page) => [
    ...checkSummary(page, index),
    ...checkSections(page),
    ...checkRules(page),
    ...checkExceptions(page),
  ]);
  // The changelog is history: it can name a rule that is gone.
  const documents = globSync(
    ['**/*.md', '.coderabbit.yaml', '.github/**/*.{md,yaml,yml}'],
    {
      exclude: ['**/node_modules', '.changeset', 'CHANGELOG.md'],
    },
  ).map((file) => file.replaceAll(path.sep, '/'));
  for (const file of documents) {
    const page = pages.get(file) ?? readPage(file);
    problems.push(...checkReferences(page, pages));
  }
  return {
    count: standards.length,
    problems: problems.toSorted(
      (a, b) => a.file.localeCompare(b.file, 'en') || a.line - b.line,
    ),
  };
}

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

  const { count, problems } = validateStandards();
  if (problems.length === 0) {
    printSuccess(`Every standard is valid (${count}).`);

    return 0;
  }
  printError(
    problems
      .map(({ file, line, message }) => `${file}:${line}: ${message}`)
      .join('\n'),
  );
  printError(
    `\nFound ${problems.length} problems. Fix them as "Write a standard" in ${INDEX} says.`,
  );

  return 1;
}
