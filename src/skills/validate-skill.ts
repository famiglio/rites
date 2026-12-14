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
 * The frontmatter between two `---` lines, then the body.
 */
const FRONTMATTER_PATTERN =
  /^---\r?\n(?<frontmatter>[\s\S]*?)\r?\n---(?:\r?\n|$)(?<body>[\s\S]*)$/u;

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
      problems.push(`unknown frontmatter field: ${key}`);
    }
  }

  return problems;
}

/**
 * Checks the text of a `SKILL.md`.
 *
 * @param content - What the `SKILL.md` holds: frontmatter, then body.
 * @param folderName - The folder of the skill, which its `name` must equal.
 * @returns The problems; none when the skill is valid.
 */
export function validateSkillText(
  content: string,
  folderName: string,
): string[] {
  const match = FRONTMATTER_PATTERN.exec(content);
  const frontmatter = match?.groups?.['frontmatter'];

  if (frontmatter === undefined) {
    return ['missing YAML frontmatter between two --- lines'];
  }

  const body = match?.groups?.['body'] ?? '';

  let data: unknown;

  try {
    data = parseYaml(frontmatter);
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);

    return [`invalid YAML frontmatter: ${reason}`];
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return ['the frontmatter must be a YAML mapping'];
  }

  const problems = checkFields(data as Record<string, unknown>, folderName);

  if (body.split('\n').length > MAX_BODY_LINES) {
    problems.push(`the body must be at most ${MAX_BODY_LINES} lines`);
  }

  return problems;
}

/**
 * Reads and checks one `SKILL.md`.
 *
 * @param file - The path of the file.
 * @returns The problems; none when the skill is valid.
 */
export function validateSkillFile(file: string): string[] {
  const { size } = statSync(file);

  return size > MAX_SKILL_FILE_BYTES
    ? [`the file must be at most ${MAX_SKILL_FILE_BYTES} bytes`]
    : validateSkillText(
        readFileSync(file, 'utf8'),
        path.basename(path.dirname(file)),
      );
}
