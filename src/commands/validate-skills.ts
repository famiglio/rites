/**
 * @file The `rites validate skills` command: checks agent skills against the
 * Agent Skills specification and the skills standard of Famiglio. Looks for
 * every `SKILL.md` in `skills/` by default, or in the given folders, files or
 * globs inside the current folder. Only reads files: names and descriptions
 * need a person, so there is no `--fix`.
 *
 * Skips what `--ignore` matches (a path, or a regular expression when no such
 * path exists) and, with `--include-gitignore`, what Git ignores. Only that
 * flag needs the `git` command.
 *
 * @see {@link https://agentskills.io/specification | Agent Skills specification}
 */

import { execFileSync } from 'node:child_process';
import {
  existsSync,
  globSync,
  readdirSync,
  realpathSync,
  statSync,
} from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { parseDocument } from 'yaml';

import { requireCommand } from '../lib/require-command.js';
import { isInside, readInsideCwd, resolveInsideCwd } from '../lib/safe-path.js';
import { print, printError, printSuccess, printWarning } from '../output.js';

const SKILL_FILE = 'SKILL.md';
const PLUGIN_MANIFESTS = ['.claude-plugin/plugin.json', 'plugin.json'] as const;
const SKILL_FOLDERS = new Set(['assets', 'references', 'scripts']);
const FIELDS = new Set([
  'allowed-tools',
  'compatibility',
  'description',
  'license',
  'metadata',
  'name',
]);
const MAX_NAME = 64;
const MAX_DESCRIPTION = 1024;
const MAX_COMPATIBILITY = 500;
const MAX_LINES = 500;

/**
 * The help text of the `validate skills` command.
 */
export const VALIDATE_SKILLS_HELP: string = [
  'Usage: rites validate skills [path ...] [options]',
  '',
  'Checks every SKILL.md against the Agent Skills specification and the skills standard of Famiglio.',
  'A path is a folder, a file or a glob pattern inside the current folder. The default is skills.',
  'Exits with 1 when a skill is not valid. Changes no files.',
  '',
  'Options:',
  '      --ignore <path>       Skip a path, or what a regular expression matches (repeatable)',
  '      --include-gitignore   Skip what Git ignores too',
  '  -h, --help                Show this help',
  '',
  'Examples:',
  '  rites validate skills',
  '  rites validate skills .agents/skills',
  "  rites validate skills 'packages/*/skills' --ignore drafts",
].join('\n');

/**
 * Says whether to skip an absolute path.
 */
export type IsIgnored = (file: string) => boolean;

/**
 * A broken rule.
 */
export interface Problem {
  /**
   * What is wrong, and what to write instead.
   */
  readonly message: string;
  /**
   * `specification`, or the name of a rule of the skills standard.
   */
  readonly rule: string;
}

/**
 * The parts of a `SKILL.md`.
 */
interface SkillFile {
  readonly body: string;
  readonly fields: Readonly<Record<string, unknown>>;
  readonly lines: number;
}

/**
 * What to skip while looking for skills.
 */
export interface IgnoreOptions {
  /**
   * Paths, or regular expressions for the paths relative to the current
   * folder.
   */
  readonly ignore: readonly string[];
  /**
   * Whether to skip what Git ignores too.
   */
  readonly includeGitignore: boolean;
}

/**
 * Writes a path with `/`, relative to a folder.
 *
 * @param root - The folder.
 * @param file - An absolute path.
 * @returns The relative path.
 */
function toRelative(root: string, file: string): string {
  return path.relative(root, file).replaceAll(path.sep, '/');
}

/**
 * Compares two texts, to sort them in the same order on every computer.
 *
 * @param a - The first text.
 * @param b - The second text.
 * @returns A negative number when the first one comes first.
 */
function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Lists the files and folders that Git ignores in the repository of the
 * current folder.
 *
 * @returns Their absolute paths. An ignored folder stands for its content.
 */
function listGitIgnored(): Set<string> {
  const options = {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: 'pipe',
  } as const;
  try {
    const up = execFileSync('git', ['rev-parse', '--show-cdup'], options);
    const top = path.resolve(up.trim());
    const list = execFileSync(
      'git',
      [
        'ls-files',
        '--others',
        '--ignored',
        '--exclude-standard',
        '--directory',
        '-z',
      ],
      { ...options, cwd: top },
    );
    const files = list.split('\0').filter((file) => file !== '');
    return new Set(files.map((file) => path.resolve(top, file)));
  } catch (error) {
    throw new Error('--include-gitignore works only in a Git repository.', {
      cause: error,
    });
  }
}

/**
 * Builds the test of one `--ignore` value inside the current folder.
 *
 * @param value - A path, or a regular expression when no such path exists. The
 * expression also skips what is inside a folder that it matches.
 * @returns The test.
 */
function createIgnoreRule(value: string): IsIgnored {
  const rawBase = path.resolve(process.cwd());
  const base = realpathSync(rawBase);
  const target = path.resolve(rawBase, value);
  if (!isInside(rawBase, target) && !isInside(base, target)) {
    throw new Error(`--ignore "${value}" must stay inside the current folder.`);
  }
  if (existsSync(target)) {
    const realTarget = realpathSync(target);
    if (!isInside(base, realTarget)) {
      throw new Error(
        `--ignore "${value}" must stay inside the current folder.`,
      );
    }
    return (file) => isInside(realTarget, file) || isInside(target, file);
  }
  try {
    const pattern = new RegExp(value, 'u');
    return (file) => {
      const activeRoot = isInside(base, file) ? base : rawBase;
      for (
        let current = file;
        current !== activeRoot && isInside(activeRoot, current);
        current = path.dirname(current)
      ) {
        if (pattern.test(toRelative(activeRoot, current))) return true;
      }
      return false;
    };
  } catch (error) {
    throw new Error(
      `--ignore "${value}" is not a path that exists, or a valid regular expression.`,
      { cause: error },
    );
  }
}

/**
 * Builds the test that says which paths to skip.
 *
 * @param options - What to skip.
 * @returns The test. It always skips the `.git` folder.
 */
export function createIgnore(options: IgnoreOptions): IsIgnored {
  const { ignore, includeGitignore } = options;
  const rules = ignore.map((value) => createIgnoreRule(value));
  const gitIgnored = includeGitignore ? listGitIgnored() : new Set();

  return (file) => {
    const isSkipped = rules.some((isIgnored) => isIgnored(file));
    if (isSkipped || path.basename(file) === '.git') return true;
    if (gitIgnored.size === 0) return false;
    for (let current = file; ; current = path.dirname(current)) {
      if (gitIgnored.has(current)) return true;
      if (current === path.dirname(current)) return false;
    }
  };
}

/**
 * Splits a `SKILL.md` into its frontmatter and its body.
 *
 * @param content - The content of the file.
 * @returns The parts, or the problem that makes them unreadable.
 */
function parseSkill(content: string): SkillFile | Problem {
  const text = content.replace(/^\u{FEFF}/u, '').replaceAll('\r\n', '\n');
  const match = /^---\n(?<yaml>.*?)(?:(?<=\n)|\n)---[\t ]*(?:\n|$)/su.exec(
    text,
  );
  if (!match) {
    return {
      message: 'The file must start with YAML frontmatter between --- lines.',
      rule: 'specification',
    };
  }

  const document = parseDocument(match.groups?.['yaml'] ?? '');
  const [error] = document.errors;
  if (error) {
    const [reason] = error.message.split('\n', 1);
    return {
      message: `The frontmatter is not valid YAML: ${reason}`,
      rule: 'specification',
    };
  }
  const fields: unknown = document.toJS();
  if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) {
    return {
      message: 'The frontmatter must have fields, such as "name: review-code".',
      rule: 'specification',
    };
  }
  return {
    body: text.slice(match[0].length),
    // The check above lets only an object through, and its values stay unknown.
    fields: fields as Record<string, unknown>,
    lines: text.replace(/\n$/u, '').split('\n').length,
  };
}

/**
 * Says whether a file is a skill. A file such as `skill.md` is one only when
 * its frontmatter has a name: it can also be a page about skills.
 *
 * @param file - The path of the file, inside the current folder.
 * @returns Whether to validate it.
 */
function isSkillFile(file: string): boolean {
  const name = path.basename(file);
  if (name === SKILL_FILE) return true;
  if (name.toLowerCase() !== SKILL_FILE.toLowerCase()) return false;
  const skill = parseSkill(readInsideCwd(file));
  return 'fields' in skill && 'name' in skill.fields;
}

/**
 * Lists the files of a folder and of the folders in it. Does not follow links.
 *
 * @param folder - The absolute path of the folder.
 * @param isIgnored - Says which paths to skip.
 * @returns The absolute paths of the files.
 */
function listFiles(folder: string, isIgnored: IsIgnored): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name);
    if (isIgnored(file)) return [];
    if (entry.isDirectory()) return listFiles(file, isIgnored);
    return entry.isFile() ? [file] : [];
  });
}

/**
 * Finds the skills in some locations inside the current folder.
 *
 * @param locations - Folders, files or globs, relative to the current folder.
 * @param isIgnored - Says which paths to skip.
 * @returns The absolute paths of the `SKILL.md` files, sorted.
 */
export function findSkills(
  locations: readonly string[],
  isIgnored: IsIgnored,
): string[] {
  const rawBase = path.resolve(process.cwd());
  const base = realpathSync(rawBase);
  const found = new Set<string>();
  for (const location of locations) {
    const target = path.resolve(rawBase, location);
    if (!isInside(rawBase, target) && !isInside(base, target)) {
      throw new Error(`"${location}" must stay inside the current folder.`);
    }
    const matches = existsSync(target)
      ? [resolveInsideCwd(location)]
      : globSync(location, {
          cwd: base,
          exclude: (file) => isIgnored(path.resolve(base, file)),
        }).map((file) => resolveInsideCwd(file));
    // A glob can match nothing yet, but a path that is missing is a mistake.
    if (matches.length === 0 && !/[!()*?[\]{}]/u.test(location)) {
      throw new Error(`"${location}" is not a file or a folder that exists.`);
    }

    // A glob such as "skills/**" matches a folder and everything in it: look
    // only in the outermost folders.
    const searched = new Set<string>();
    for (const match of matches.toSorted(compareText)) {
      if (searched.has(path.dirname(match))) {
        searched.add(match);
        continue;
      }
      if (isIgnored(match)) continue;
      const isFolder = statSync(match).isDirectory();
      if (isFolder) searched.add(match);
      const files = isFolder ? listFiles(match, isIgnored) : [match];
      for (const file of files) if (isSkillFile(file)) found.add(file);
    }
  }
  return [...found].toSorted(compareText);
}

/**
 * Finds the name of the plugin that holds a skill inside the current folder.
 *
 * @param folder - The folder of the skill.
 * @returns The name in the nearest plugin manifest inside the current folder.
 */
function findPluginName(folder: string): string | undefined {
  const base = realpathSync(process.cwd());
  const start = resolveInsideCwd(folder);
  for (let current = start; ; current = path.dirname(current)) {
    for (const manifest of PLUGIN_MANIFESTS) {
      const file = path.join(current, manifest);
      if (!existsSync(file)) continue;
      // The type of the name stays unknown until the check below.
      const { name } = JSON.parse(readInsideCwd(file)) as {
        name?: unknown;
      };
      return typeof name === 'string' ? name : undefined;
    }
    const isTop =
      current === base ||
      existsSync(path.join(current, '.git')) ||
      current === path.dirname(current);
    if (isTop) return undefined;
  }
}

/**
 * Checks the `name` field.
 *
 * @param name - The value of the field.
 * @param folder - The folder of the skill.
 * @returns The problems.
 */
function checkName(name: unknown, folder: string): Problem[] {
  if (typeof name !== 'string' || name === '') {
    return [
      { message: '"name" must be a text, and not empty.', rule: 'valid-name' },
    ];
  }

  const problems: Problem[] = [];
  const add = (rule: string, message: string): void => {
    problems.push({ message, rule });
  };
  const words = name.split('-');
  const plugin = findPluginName(folder);

  if (name.length > MAX_NAME) {
    add(
      'valid-name',
      `"name" has ${name.length} characters. The limit is ${MAX_NAME}.`,
    );
  }
  if (!/^[\da-z]+(?:-[\da-z]+)*$/u.test(name)) {
    add(
      'valid-name',
      `"${name}" must have only lowercase letters, numbers and single hyphens between words.`,
    );
  }
  if (name !== path.basename(folder)) {
    add(
      'valid-name',
      `"${name}" must be the same as its folder, "${path.basename(folder)}".`,
    );
  }
  if (/anthropic|claude/iu.test(name)) {
    add('valid-name', `"${name}" must not contain "anthropic" or "claude".`);
  }
  if (words.length < 2) {
    add(
      'verb-and-object',
      `"${name}" must be a verb and its object, such as "review-code".`,
    );
  }
  // A gerund has a vowel before "ing": "reviewing" does, but "spring" does not.
  if (/[aeiouy].*ing$/u.test(words[0] ?? '')) {
    add(
      'verb-and-object',
      `"${name}" must start with an imperative verb, such as "review", not "reviewing".`,
    );
  }
  if (plugin !== undefined && `-${name}-`.includes(`-${plugin}-`)) {
    add(
      'no-plugin-name',
      `"${name}" must not repeat the name of the plugin, "${plugin}".`,
    );
  }
  return problems;
}

/**
 * Checks the `description` field.
 *
 * @param description - The value of the field.
 * @returns The problems.
 */
function checkDescription(description: unknown): Problem[] {
  const rule = 'clear-description';
  if (typeof description !== 'string' || description.trim() === '') {
    return [{ message: '"description" must be a text, and not empty.', rule }];
  }

  const problems: Problem[] = [];
  const { length } = [...description];
  const [firstWord = ''] = description.trim().split(/\s/u, 1);
  if (length > MAX_DESCRIPTION) {
    problems.push({
      message: `"description" has ${length} characters. The limit is ${MAX_DESCRIPTION}.`,
      rule,
    });
  }
  if (!/\S\s+Use when\b/u.test(description)) {
    problems.push({
      message:
        '"description" must say what the skill does, then when to use it, starting with "Use when".',
      rule,
    });
  }
  if (!/(?:s|ly)$/u.test(firstWord)) {
    problems.push({
      message: `"description" must be in the third person, such as "Reviews a pull request". It starts with "${firstWord}".`,
      rule,
    });
  }
  if (/<\/?[a-z][^>]*>/iu.test(description)) {
    problems.push({
      message: '"description" must not contain XML tags.',
      rule,
    });
  }
  return problems;
}

/**
 * Checks the optional fields, and looks for unknown ones.
 *
 * @param fields - The fields of the frontmatter.
 * @returns The problems.
 */
function checkOtherFields(fields: SkillFile['fields']): Problem[] {
  const messages: string[] = [];
  const { compatibility, metadata } = fields;

  for (const field of Object.keys(fields)) {
    if (FIELDS.has(field)) continue;
    messages.push(
      `"${field}" is not a field of the specification. Remove it, or move it to "metadata".`,
    );
  }
  for (const field of ['allowed-tools', 'compatibility', 'license']) {
    if (!Object.hasOwn(fields, field) || typeof fields[field] === 'string')
      continue;
    messages.push(`"${field}" must be a text.`);
  }
  if (typeof compatibility === 'string') {
    const { length } = [...compatibility];
    if (length === 0 || length > MAX_COMPATIBILITY) {
      messages.push(
        `"compatibility" has ${length} characters. It must have from 1 to ${MAX_COMPATIBILITY}.`,
      );
    }
  }
  if ('metadata' in fields) {
    const isMap =
      typeof metadata === 'object' &&
      metadata !== null &&
      !Array.isArray(metadata);
    const values = isMap ? Object.entries(metadata) : [];
    if (!isMap) messages.push('"metadata" must have fields.');
    for (const [key, value] of values) {
      if (typeof value === 'string') continue;
      messages.push(
        `"metadata.${key}" must be a text. Put its value in quotes.`,
      );
    }
  }
  return messages.map((message) => ({ message, rule: 'specification' }));
}

/**
 * Checks the title, the steps and the length of a `SKILL.md`.
 *
 * @param skill - The parts of the file.
 * @param prose - The body, without its code blocks.
 * @returns The problems.
 */
function checkBody(skill: SkillFile, prose: string): Problem[] {
  const problems: Problem[] = [];
  if (!/^\s*# \S/u.test(prose)) {
    problems.push({
      message: 'The text must start with a title, such as "# Review code".',
      rule: 'numbered-steps',
    });
  }
  if (!/^ {0,3}1[).] +\S/mu.test(prose)) {
    problems.push({
      message: 'The text must have the task as numbered steps.',
      rule: 'numbered-steps',
    });
  }
  if (skill.lines >= MAX_LINES) {
    problems.push({
      message: `The file has ${skill.lines} lines. It must have fewer than ${MAX_LINES}: move the details to references/.`,
      rule: 'short-skill-file',
    });
  }
  return problems;
}

/**
 * Writes the label of a link in one form: Markdown ignores its case and spaces.
 *
 * @param label - The label, without its brackets.
 * @returns The label to compare.
 */
function toLabel(label: string): string {
  return label.trim().replaceAll(/\s+/gu, ' ').toLowerCase();
}

/**
 * Lists where the links of a text lead.
 *
 * @param prose - The text, without its code blocks.
 * @returns The paths and the URLs, without their anchors. A definition such as
 * `[list]: references/list.md` counts only when a link uses it.
 */
function listLinks(prose: string): Set<string> {
  const definitions = new Map<string, string>();
  const text = prose
    // Inline code has no links. It keeps its words, because it can be a label.
    .replaceAll(
      /(?<![\\`])(?<ticks>`+)(?!`)(?:(?!\n[\t ]*\n)[\s\S])*?(?<!`)\k<ticks>(?!`)/gu,
      (code) => code.replaceAll(/[[\]]/gu, ''),
    )
    .replaceAll(
      /^\[(?<label>[^\]]+)\]:\s*<?(?<target>[^\s#>]+).*$/gmu,
      (_, label: string, target: string) => {
        definitions.set(toLabel(label), target);
        return '';
      },
    );

  const targets = Array.from(
    text.matchAll(/\]\(\s*<?(?<target>[^\s#)>]+)/gu),
    ({ groups }) => groups?.['target'] ?? '',
  );
  // `[text][label]`, `[label][]` and `[label]`, but not `[text](target)`.
  for (const { groups } of text.matchAll(
    /\[(?<first>[^[\]]+)\](?:\[(?<second>[^[\]]*)\]|(?!\())/gu,
  )) {
    const label = groups?.['second'] || groups?.['first'] || '';
    const target = definitions.get(toLabel(label));
    if (target !== undefined) targets.push(target);
  }
  return new Set(targets.map((target) => path.posix.normalize(target)));
}

/**
 * Checks the files next to a `SKILL.md`, and the links to its references.
 *
 * @param folder - The folder of the skill.
 * @param prose - The body, without its code blocks.
 * @param isIgnored - Says which paths to skip.
 * @returns The problems.
 */
function checkFiles(
  folder: string,
  prose: string,
  isIgnored: IsIgnored,
): Problem[] {
  const problems: Problem[] = [];
  const entries = readdirSync(folder, { withFileTypes: true });
  for (const entry of entries) {
    const isExpected = entry.isDirectory()
      ? SKILL_FOLDERS.has(entry.name)
      : entry.name.toLowerCase() === SKILL_FILE.toLowerCase();
    if (isExpected || isIgnored(path.join(folder, entry.name))) continue;
    problems.push({
      message: `"${entry.name}" must be in references/, assets/ or scripts/.`,
      rule: 'standard-folders',
    });
  }

  const linked = listLinks(prose);
  const references = path.join(folder, 'references');
  const files = existsSync(references) ? listFiles(references, isIgnored) : [];
  for (const file of files) {
    const name = toRelative(folder, file);
    if (linked.has(name)) continue;
    problems.push({
      message: `${SKILL_FILE} must link directly to "${name}".`,
      rule: 'direct-references',
    });
  }
  return problems;
}

/**
 * Validates one skill inside the current folder.
 *
 * @param file - The path of its `SKILL.md`, inside the current folder.
 * @param isIgnored - Says which paths to skip.
 * @returns The problems. Empty when the skill is valid.
 */
export function validateSkill(
  file: string,
  isIgnored: IsIgnored = () => false,
): Problem[] {
  const resolved = resolveInsideCwd(file);
  const folder = path.dirname(resolved);
  const problems: Problem[] = [];
  if (path.basename(resolved) !== SKILL_FILE) {
    problems.push({
      message: `The file must be named exactly ${SKILL_FILE}.`,
      rule: 'standard-folders',
    });
  }

  const skill = parseSkill(readInsideCwd(resolved));
  if ('rule' in skill) return [...problems, skill];
  const prose = skill.body.replaceAll(
    /^ {0,3}(?<fence>`{3,}|~{3,}).*?^ {0,3}\k<fence>[`~]*[\t ]*$/gmsu,
    '',
  );
  return [
    ...problems,
    ...checkName(skill.fields['name'], folder),
    ...checkDescription(skill.fields['description']),
    ...checkOtherFields(skill.fields),
    ...checkBody(skill, prose),
    ...checkFiles(folder, prose, isIgnored),
  ];
}

/**
 * Runs the `validate skills` command with its arguments, and prints the
 * problems of each skill.
 *
 * @param args - The arguments after `rites validate skills`.
 * @returns The exit code: 1 when a skill is not valid.
 */
export function runValidateSkills(args: readonly string[]): number {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args: [...args],
    options: {
      help: { default: false, short: 'h', type: 'boolean' },
      ignore: { default: [], multiple: true, type: 'string' },
      'include-gitignore': { default: false, type: 'boolean' },
    },
  });
  if (values.help) {
    print(VALIDATE_SKILLS_HELP);

    return 0;
  }
  if (values['include-gitignore']) {
    requireCommand('git', {
      reason: '--include-gitignore needs it to know which files to skip.',
      url: 'https://git-scm.com/downloads',
    });
  }

  const base = realpathSync(process.cwd());
  const isIgnored = createIgnore({
    ignore: values.ignore,
    includeGitignore: values['include-gitignore'],
  });
  const locations = positionals.length === 0 ? ['skills'] : positionals;
  const skills = findSkills(locations, isIgnored);

  let invalid = 0;
  for (const skill of skills) {
    const problems = validateSkill(skill, isIgnored);
    if (problems.length === 0) continue;
    invalid += 1;
    const lines = problems.map(({ message, rule }) => `  ${rule}: ${message}`);
    printError([toRelative(base, skill), ...lines].join('\n'));
  }

  if (invalid > 0) {
    printError(
      `\n${invalid} of ${skills.length} skills are not valid. Fix the problems above: each one starts with the rule that it breaks.`,
    );

    return 1;
  }
  if (skills.length === 0) {
    printWarning(`Warning: no ${SKILL_FILE} found.`);
  } else {
    printSuccess(`Every skill is valid (${skills.length}).`);
  }

  return 0;
}
