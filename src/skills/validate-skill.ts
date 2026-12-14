/**
 * @file Checks Agent Skills against the Agent Skills specification
 * (https://agentskills.io/specification): finds the `SKILL.md` files of the
 * given paths, and checks the frontmatter and the length of each one. Reads
 * files; writes nothing.
 */

import {
  existsSync,
  globSync,
  readdirSync,
  readFileSync,
  statSync,
} from 'node:fs';
import path from 'node:path';

import { parse as parseYaml } from 'yaml';

import type { FileProblem } from './check-links.js';
import { checkSkillLinks, linkedMarkdownFiles } from './check-links.js';
import type { RequiredValues, Standards } from './famiglio-rules.js';
import {
  checkCitedIds,
  checkFamiglioRules,
  checkRequiredValues,
} from './famiglio-rules.js';
import { splitMarkdown } from './markdown.js';

/**
 * What to check in a skill besides the specification and the links.
 */
export interface SkillCheckOptions extends RequiredValues {
  /**
   * The Markdown files whose links are already checked, so that a file that
   * several skills link is checked once.
   */
  checked?: Set<string>;
  /**
   * The standards, to check the Famiglio rules.
   */
  standards?: Standards;
}

/**
 * A problem at a line of a `SKILL.md`.
 */
export interface LineProblem {
  /**
   * The one-based line of the problem.
   */
  line: number;
  /**
   * What is wrong.
   */
  message: string;
}

/**
 * The name of the file of a skill.
 */
export const SKILL_FILE = 'SKILL.md';

/**
 * The largest `SKILL.md` that is read, in bytes (IV-4).
 */
export const MAX_SKILL_FILE_BYTES: number = 1024 * 1024;

/**
 * The folders that are never walked: they hold the skills of other packages.
 */
const SKIPPED_FOLDERS: ReadonlySet<string> = new Set(['.git', 'node_modules']);

/**
 * The frontmatter fields that the specification defines.
 */
const KNOWN_FIELDS: ReadonlySet<string> = new Set([
  'allowed-tools',
  'compatibility',
  'description',
  'license',
  'metadata',
  'name',
]);

/**
 * The longest `name`.
 */
const MAX_NAME_LENGTH = 64;

/**
 * The longest `description`.
 */
const MAX_DESCRIPTION_LENGTH = 1024;

/**
 * The longest `compatibility`.
 */
const MAX_COMPATIBILITY_LENGTH = 500;

/**
 * The most lines in the body of a `SKILL.md`.
 */
const MAX_BODY_LINES = 500;

/**
 * Lowercase letters and digits, with single hyphens between them.
 */
const NAME_PATTERN = /^[\da-z]+(?:-[\da-z]+)*$/u;

/**
 * The prefix of the problem about an unknown field.
 */
const UNKNOWN_FIELD = 'unknown frontmatter field: ';

/**
 * Collects the `SKILL.md` files under a folder, without the skipped folders.
 *
 * @param folder - The folder to walk.
 * @returns The absolute paths of the files.
 */
function walk(folder: string): string[] {
  const files: string[] = [];
  const entries = readdirSync(folder, { withFileTypes: true });

  for (const entry of entries) {
    const full = path.join(folder, entry.name);

    if (entry.isDirectory()) {
      if (!SKIPPED_FOLDERS.has(entry.name)) {
        files.push(...walk(full));
      }
    } else if (entry.isFile() && entry.name === SKILL_FILE) {
      files.push(full);
    }
  }

  return files;
}

/**
 * Finds the `SKILL.md` files of the given paths. A path that exists is used
 * as it is, even when its name holds glob characters; any other path is a
 * glob pattern. A folder is walked for `SKILL.md` files; a file is checked
 * whatever its name.
 *
 * @param targets - Files, folders or glob patterns.
 * @param cwd - The folder that relative paths start from.
 * @returns The absolute paths of the files, sorted, without duplicates.
 * @throws {Error} When a path does not exist and its pattern matches nothing.
 */
export function collectSkillFiles(
  targets: readonly string[],
  cwd: string,
): string[] {
  const files = new Set<string>();

  for (const target of targets) {
    const resolved = path.resolve(cwd, target);
    const matches = existsSync(resolved)
      ? [resolved]
      : globSync(target, { cwd }).map((match) => path.resolve(cwd, match));

    if (matches.length === 0) {
      throw new Error(`Not found: ${target}`);
    }

    for (const match of matches) {
      if (statSync(match).isDirectory()) {
        for (const file of walk(match)) {
          files.add(file);
        }
      } else {
        files.add(match);
      }
    }
  }

  return [...files].toSorted((a, b) => a.localeCompare(b));
}

/**
 * Checks the `metadata` field: a mapping of strings to strings.
 *
 * @param metadata - The value of the field.
 * @returns The problems.
 */
function checkMetadata(metadata: unknown): string[] {
  return typeof metadata !== 'object' ||
    metadata === null ||
    Array.isArray(metadata)
    ? ['metadata must be a mapping of string keys to string values']
    : Object.entries(metadata)
        .filter(([, value]) => typeof value !== 'string')
        .map(([key]) => `metadata.${key} must be a string`);
}

/**
 * Checks the fields of a frontmatter.
 *
 * @param data - The parsed frontmatter.
 * @param folderName - The name of the folder of the skill.
 * @returns The problems.
 */
function checkFields(
  data: Readonly<Record<string, unknown>>,
  folderName: string,
): string[] {
  const problems: string[] = [];
  const { name, description, license, compatibility, metadata } = data;

  if (typeof name !== 'string' || name.length === 0) {
    problems.push('name is required and must be a non-empty string');
  } else {
    if (name.length > MAX_NAME_LENGTH) {
      problems.push(`name must be at most ${MAX_NAME_LENGTH} characters`);
    }

    if (!NAME_PATTERN.test(name)) {
      problems.push(
        'name must be lowercase letters and digits, with single hyphens between them',
      );
    }

    if (name !== folderName) {
      problems.push(`name must match the name of its folder (${folderName})`);
    }
  }

  if (typeof description !== 'string' || description.trim().length === 0) {
    problems.push('description is required and must not be empty');
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    problems.push(
      `description must be at most ${MAX_DESCRIPTION_LENGTH} characters`,
    );
  }

  if (license !== undefined && typeof license !== 'string') {
    problems.push('license must be a string');
  }

  if (compatibility !== undefined) {
    if (typeof compatibility !== 'string') {
      problems.push('compatibility must be a string');
    } else if (
      compatibility.length === 0 ||
      compatibility.length > MAX_COMPATIBILITY_LENGTH
    ) {
      problems.push(
        `compatibility must be 1 to ${MAX_COMPATIBILITY_LENGTH} characters`,
      );
    }
  }

  if (metadata !== undefined) {
    problems.push(...checkMetadata(metadata));
  }

  if (
    data['allowed-tools'] !== undefined &&
    typeof data['allowed-tools'] !== 'string'
  ) {
    problems.push('allowed-tools must be a space-separated string');
  }

  for (const key of Object.keys(data)) {
    if (!KNOWN_FIELDS.has(key)) {
      problems.push(`${UNKNOWN_FIELD}${key}`);
    }
  }

  return problems;
}

/**
 * Finds the line of a frontmatter field, from the field named at the start
 * of a problem.
 *
 * @param message - The problem, such as "name must …" or "metadata.x must …".
 * @param frontmatterLines - The lines between the two `---` lines.
 * @returns The one-based line in the file, or 1 when the field is not found.
 */
function fieldLine(
  message: string,
  frontmatterLines: readonly string[],
): number {
  const key = message.startsWith(UNKNOWN_FIELD)
    ? message.slice(UNKNOWN_FIELD.length)
    : (message.split(/[ .]/u, 1)[0] ?? '');
  const index = frontmatterLines.findIndex((line) =>
    line.startsWith(`${key}:`),
  );

  // Line 1 is the opening "---".
  return index === -1 ? 1 : index + 2;
}

/**
 * Checks the text of a `SKILL.md`: its frontmatter and the length of its body.
 *
 * @param content - What the `SKILL.md` holds: frontmatter, then body.
 * @param folderName - The folder of the skill, which its `name` must equal.
 * @returns The problems, with their lines; none when the skill is valid.
 */
export function checkSkillText(
  content: string,
  folderName: string,
): LineProblem[] {
  const { lines, frontmatter, bodyStart } = splitMarkdown(content);

  if (frontmatter === undefined) {
    return [
      { line: 1, message: 'missing YAML frontmatter between two --- lines' },
    ];
  }

  let data: unknown;

  try {
    data = parseYaml(frontmatter);
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);

    return [{ line: 1, message: `invalid YAML frontmatter: ${reason}` }];
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return [{ line: 1, message: 'the frontmatter must be a YAML mapping' }];
  }

  const frontmatterLines = frontmatter.split('\n');
  const problems = checkFields(data as Record<string, unknown>, folderName).map(
    (message) => ({ line: fieldLine(message, frontmatterLines), message }),
  );

  if (lines.length - bodyStart > MAX_BODY_LINES) {
    problems.push({
      line: bodyStart + MAX_BODY_LINES + 1,
      message: `the body must be at most ${MAX_BODY_LINES} lines`,
    });
  }

  return problems;
}

/**
 * Checks the text of a `SKILL.md`: its frontmatter and the length of its body.
 *
 * @param content - What the `SKILL.md` holds: frontmatter, then body.
 * @param folderName - The folder of the skill, which its `name` must equal.
 * @returns The problems; none when the skill is valid.
 */
export function validateSkillText(
  content: string,
  folderName: string,
): string[] {
  return checkSkillText(content, folderName).map(({ message }) => message);
}

/**
 * Reads and checks one skill: the frontmatter and length of its `SKILL.md`,
 * its links, its references, the required values, and, with the standards,
 * the Famiglio rules, with the cited IDs of the files it links.
 *
 * @param file - The absolute path of the `SKILL.md`.
 * @param options - The files already checked, the standards, and the
 *   required values.
 * @returns The problems, sorted by file and line; none when the skill is
 *   valid.
 */
export function checkSkillFile(
  file: string,
  options: Readonly<SkillCheckOptions> = {},
): FileProblem[] {
  const { checked = new Set<string>(), standards } = options;

  if (statSync(file).size > MAX_SKILL_FILE_BYTES) {
    return [
      {
        file,
        line: 1,
        message: `the file must be at most ${MAX_SKILL_FILE_BYTES} bytes`,
      },
    ];
  }

  const content = readFileSync(file, 'utf8');
  const markdown = splitMarkdown(content);
  // The linked files not yet checked by another skill, for the cited IDs.
  const linked = linkedMarkdownFiles(file, markdown).filter(
    (linkedFile) => !checked.has(linkedFile),
  );
  const problems: FileProblem[] = [
    ...checkSkillText(content, path.basename(path.dirname(file))).map(
      (problem) => ({ file, ...problem }),
    ),
    ...checkSkillLinks(file, markdown, checked),
    ...checkRequiredValues(file, markdown, options),
  ];

  if (standards !== undefined) {
    problems.push(...checkFamiglioRules(file, markdown, standards));

    for (const linkedFile of linked) {
      if (!(statSync(linkedFile).size <= MAX_SKILL_FILE_BYTES)) {
        continue;
      }

      const linkedMarkdown = splitMarkdown(readFileSync(linkedFile, 'utf8'));

      problems.push(...checkCitedIds(linkedFile, linkedMarkdown, standards));
    }
  }

  return problems.toSorted(
    (a, b) => a.file.localeCompare(b.file) || a.line - b.line,
  );
}
