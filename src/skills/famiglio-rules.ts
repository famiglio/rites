/**
 * @file The Famiglio rules for skills, from famiglio/rede's lint-skills
 * script: the "Use when" description (DOC-13), the `#` title and the
 * `## Steps` and `## References` sections (DOC-14), the link between each
 * skill and its standard (DOC-5), the requirement block copied from the
 * standard (ADR 0007 of rede), and the cited requirement IDs (DOC-3). Also
 * the license and author that every skill must declare, and the new text of
 * a skill whose requirement block must be synced. Reads the skills and the
 * standards; writes nothing: the command writes the synced files.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { parse as parseYaml } from 'yaml';

import type { FileProblem } from './check-links.js';
import type { MarkdownLines } from './markdown.js';
import { proseLines, splitMarkdown } from './markdown.js';

/**
 * A standard, with what the skill rules need from it.
 */
export interface Standard {
  /**
   * Its identifier: the name of its file, without `.md`.
   */
  id: string;
  /**
   * The absolute path of its file.
   */
  file: string;
  /**
   * The skills that its frontmatter lists.
   */
  skills: string[];
  /**
   * The IDs of its requirements, such as `RL-15`.
   */
  requirementIds: Set<string>;
  /**
   * Each requirement on one line, with its links as plain text.
   */
  requirements: string[];
}

/**
 * The standards of a folder.
 */
export interface Standards {
  /**
   * The folder, as an absolute path.
   */
  folder: string;
  /**
   * The standards, by identifier.
   */
  byId: Map<string, Standard>;
  /**
   * The standards, by requirement prefix, such as `RL`.
   */
  byPrefix: Map<string, Standard>;
}

/**
 * The values that every skill must declare.
 */
export interface RequiredValues {
  /**
   * The `license`, if one is required.
   */
  license?: string;
  /**
   * The `metadata.author`, if one is required.
   */
  author?: string;
}

/**
 * The most standards that are read.
 */
export const MAX_STANDARDS = 500;

/**
 * The largest standard that is read, in bytes (IV-4).
 */
export const MAX_STANDARD_BYTES: number = 1024 * 1024;

/**
 * Lowercase letters and digits, with single hyphens between them.
 */
const KEBAB_CASE = /^[\da-z]+(?:-[\da-z]+)*$/u;

/**
 * A requirement prefix, such as `RL`.
 */
const PREFIX = /^[A-Z][\dA-Z]{1,9}$/u;

/**
 * A requirement in the Requirements section of a standard.
 */
const REQUIREMENT = /^- \*\*(?<id>[A-Z][\dA-Z]*-\d+)\*\* \(/u;

/**
 * A cited requirement ID, such as `RL-15`.
 */
const CITED_ID = /\b(?<prefix>[A-Z][\dA-Z]{1,9})-\d+\b/gu;

/**
 * A Markdown link, whose text is kept when a requirement is put on one line.
 */
const LINK = /\[(?<text>[^\]]*)\]\([^)]*\)/gu;

/**
 * The start marker of a requirement block.
 */
const BLOCK_START = /^<!-- famiglio:requirements:start (?<id>[\da-z-]+) -->$/u;

/**
 * The end marker of a requirement block.
 */
const BLOCK_END = '<!-- famiglio:requirements:end -->';

/**
 * A continuation line of a list item: indented text.
 */
const CONTINUATION = /^\s+\S/u;

/**
 * Parses the frontmatter of a split Markdown file.
 *
 * @param markdown - The split file.
 * @returns The frontmatter, or an empty mapping when it is missing or not a
 *   mapping: the specification checks report those.
 */
export function readFrontmatter(
  markdown: Readonly<MarkdownLines>,
): Record<string, unknown> {
  if (markdown.frontmatter === undefined) {
    return {};
  }

  let data: unknown;

  try {
    data = parseYaml(markdown.frontmatter);
  } catch (error: unknown) {
    // The specification checks report invalid YAML; the rules see no fields.
    if (error instanceof Error) {
      return {};
    }

    throw error;
  }

  return typeof data === 'object' && data !== null && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : {};
}

/**
 * Writes a requirement on one line, with its links as plain text.
 *
 * @param text - The requirement, maybe on several lines.
 * @returns The requirement on one line.
 */
export function oneLine(text: string): string {
  return text.replaceAll(LINK, '$<text>').replaceAll(/\s+/gu, ' ').trim();
}

/**
 * Collects the items of a Markdown list: each item line with the indented
 * lines that follow it. Any other line, blank lines included, ends the item.
 *
 * @param lines - The lines that hold the list, and maybe other text.
 * @param isItem - Whether a line starts an item.
 * @returns The items, each on one line.
 */
function listItems(
  lines: readonly string[],
  isItem: (line: string) => boolean,
): string[] {
  const items: string[][] = [];
  let current: string[] | undefined;

  for (const line of lines) {
    if (isItem(line)) {
      current = [line];
      items.push(current);
    } else if (current !== undefined && CONTINUATION.test(line)) {
      current.push(line);
    } else {
      current = undefined;
    }
  }

  return items.map((item) => oneLine(item.join(' ')));
}

/**
 * Reads one standard.
 *
 * @param file - The absolute path of the file.
 * @returns The standard, and its requirement prefix when it has a valid one.
 */
function readStandard(file: string): {
  standard: Standard;
  prefix: string | undefined;
} {
  if (statSync(file).size > MAX_STANDARD_BYTES) {
    throw new Error(
      `${file} is over ${MAX_STANDARD_BYTES} bytes: it is not read as a standard.`,
    );
  }

  const markdown = splitMarkdown(readFileSync(file, 'utf8'));
  const data = readFrontmatter(markdown);
  const section: string[] = [];
  let isInRequirements = false;

  for (const [, text] of proseLines(markdown, true)) {
    if (text.startsWith('## ')) {
      isInRequirements = text.slice(3).trim() === 'Requirements';
    } else if (isInRequirements) {
      section.push(text);
    }
  }

  const requirements = listItems(section, (line) => REQUIREMENT.test(line));
  const requirementIds = new Set(
    requirements.flatMap(
      (item) => REQUIREMENT.exec(item)?.groups?.['id'] ?? [],
    ),
  );
  const skills = Array.isArray(data['skills'])
    ? data['skills'].filter((item): item is string => typeof item === 'string')
    : [];
  const prefix =
    typeof data['prefix'] === 'string' && PREFIX.test(data['prefix'])
      ? data['prefix']
      : undefined;

  return {
    standard: {
      id: path.basename(file, '.md'),
      file,
      skills,
      requirementIds,
      requirements,
    },
    prefix,
  };
}

/**
 * Reads the standards of a folder: each `.md` file but `README.md`.
 *
 * @param folder - The absolute path of the folder.
 * @returns The standards, by identifier and by prefix.
 * @throws {Error} When the folder does not exist, or holds too many files.
 */
export function readStandards(folder: string): Standards {
  if (!existsSync(folder) || !statSync(folder).isDirectory()) {
    throw new Error(`The standards folder ${folder} does not exist.`);
  }

  const entries = readdirSync(folder)
    .filter((entry) => entry.endsWith('.md') && entry !== 'README.md')
    .toSorted((a, b) => a.localeCompare(b));

  if (entries.length > MAX_STANDARDS) {
    throw new Error(
      `The standards folder ${folder} holds more than ${MAX_STANDARDS} files.`,
    );
  }

  const byId = new Map<string, Standard>();
  const byPrefix = new Map<string, Standard>();

  for (const entry of entries) {
    const { standard, prefix } = readStandard(path.join(folder, entry));

    byId.set(standard.id, standard);

    if (prefix !== undefined) {
      byPrefix.set(prefix, standard);
    }
  }

  return { folder, byId, byPrefix };
}

/**
 * Writes the requirement block of a standard.
 *
 * @param standard - The source standard.
 * @returns The lines of the block, from the start marker to the end marker.
 */
export function requirementBlock(standard: Readonly<Standard>): string[] {
  return [
    `<!-- famiglio:requirements:start ${standard.id} -->`,
    `<!-- Copied from the ${standard.id} standard by \`rites skills --sync\`. Do not edit. -->`,
    '',
    ...standard.requirements,
    '',
    BLOCK_END,
  ];
}

/**
 * Finds the requirement block of a skill.
 *
 * @param markdown - The split `SKILL.md`.
 * @returns The standard it names and the indexes of its two markers, or
 *   `undefined` when it has no block, or no end marker.
 */
export function findRequirementBlock(
  markdown: Readonly<MarkdownLines>,
): { id: string; start: number; end: number } | undefined {
  for (const [start, text] of proseLines(markdown, true)) {
    const id = BLOCK_START.exec(text)?.groups?.['id'];

    if (id !== undefined) {
      const end = markdown.lines.indexOf(BLOCK_END, start + 1);

      return end === -1 ? undefined : { id, start, end };
    }
  }

  return undefined;
}

/**
 * Finds the one-based line of a frontmatter field.
 *
 * @param markdown - The split file.
 * @param key - The name of the field, such as `license`.
 * @returns The line, or 1 when the field is not found.
 */
function fieldLine(markdown: Readonly<MarkdownLines>, key: string): number {
  const index = (markdown.frontmatter ?? '')
    .split('\n')
    .findIndex((line) => line.trimStart().startsWith(`${key}:`));

  return index === -1 ? 1 : index + 2;
}

/**
 * Checks the requirement block of a skill against its standard.
 *
 * @param file - The absolute path of the `SKILL.md`.
 * @param markdown - The split `SKILL.md`.
 * @param standard - The standard that the skill names.
 * @param standards - The standards, for the fix command.
 * @returns The problems.
 */
function checkRequirementBlock(
  file: string,
  markdown: Readonly<MarkdownLines>,
  standard: Readonly<Standard>,
  standards: Readonly<Standards>,
): FileProblem[] {
  const block = findRequirementBlock(markdown);
  const fix = `Run \`rites skills --sync --standards ${path.relative(process.cwd(), standards.folder) || '.'}\`.`;

  if (block === undefined) {
    return [
      {
        file,
        line: markdown.bodyStart + 1,
        message: `missing the requirement block of the ${standard.id} standard. ${fix}`,
      },
    ];
  }

  const items = listItems(
    markdown.lines.slice(block.start + 1, block.end),
    (line) => line.startsWith('- '),
  );
  const isSame =
    block.id === standard.id &&
    items.length === standard.requirements.length &&
    items.every((item, index) => item === standard.requirements[index]);

  return isSame
    ? []
    : [
        {
          file,
          line: block.start + 1,
          message: `the requirement block differs from the ${standard.id} standard. ${fix}`,
        },
      ];
}

/**
 * Checks that each cited requirement ID with a known prefix exists.
 *
 * @param file - The absolute path of the file.
 * @param markdown - The split file.
 * @param standards - The standards, by ID and by requirement prefix.
 * @returns The problems.
 */
export function checkCitedIds(
  file: string,
  markdown: Readonly<MarkdownLines>,
  standards: Readonly<Standards>,
): FileProblem[] {
  const problems: FileProblem[] = [];

  for (const [index, text] of proseLines(markdown, true)) {
    for (const match of text.matchAll(CITED_ID)) {
      const owner = standards.byPrefix.get(match.groups?.['prefix'] ?? '');

      if (owner !== undefined && !owner.requirementIds.has(match[0])) {
        problems.push({
          file,
          line: index + 1,
          message: `${match[0]} does not exist in the ${owner.id} standard`,
        });
      }
    }
  }

  return problems;
}

/**
 * Checks the license and author that every skill must declare.
 *
 * @param file - The absolute path of the `SKILL.md`.
 * @param markdown - The split `SKILL.md`.
 * @param required - The values to declare.
 * @returns The problems.
 */
export function checkRequiredValues(
  file: string,
  markdown: Readonly<MarkdownLines>,
  required: Readonly<RequiredValues>,
): FileProblem[] {
  const data = readFrontmatter(markdown);
  const metadata =
    typeof data['metadata'] === 'object' && data['metadata'] !== null
      ? (data['metadata'] as Record<string, unknown>)
      : {};
  const problems: FileProblem[] = [];

  if (required.license !== undefined && data['license'] !== required.license) {
    problems.push({
      file,
      line: fieldLine(markdown, 'license'),
      message: `license must be "${required.license}"`,
    });
  }

  if (required.author !== undefined && metadata['author'] !== required.author) {
    problems.push({
      file,
      line: fieldLine(markdown, 'author'),
      message: `metadata.author must be "${required.author}"`,
    });
  }

  return problems;
}

/**
 * Checks a skill against the Famiglio rules: its description, its sections,
 * its standard and requirement block, and its cited IDs.
 *
 * @param file - The absolute path of the `SKILL.md`.
 * @param markdown - The split `SKILL.md`.
 * @param standards - The standards, by ID and by requirement prefix.
 * @returns The problems, in the skill and in its standard.
 */
export function checkFamiglioRules(
  file: string,
  markdown: Readonly<MarkdownLines>,
  standards: Readonly<Standards>,
): FileProblem[] {
  const problems: FileProblem[] = [];
  const name = path.basename(path.dirname(file));
  const data = readFrontmatter(markdown);
  const prose = proseLines(markdown, true);
  const report = (line: number, message: string): void => {
    problems.push({ file, line, message });
  };

  if (
    typeof data['description'] === 'string' &&
    !data['description'].includes('Use when')
  ) {
    report(
      fieldLine(markdown, 'description'),
      'description must say "Use when …" to name what loads the skill (DOC-13)',
    );
  }

  if (prose.every(([, text]) => !text.startsWith('# '))) {
    report(markdown.bodyStart + 1, 'missing the "#" title (DOC-14)');
  }

  if (prose.every(([, text]) => text.trim() !== '## Steps')) {
    report(markdown.bodyStart + 1, 'missing the "## Steps" section (DOC-14)');
  }

  const references = path.join(path.dirname(file), 'references');

  if (
    existsSync(references) &&
    prose.every(([, text]) => text.trim() !== '## References')
  ) {
    report(
      markdown.bodyStart + 1,
      'missing the "## References" section, which links the files of references/ (DOC-14)',
    );
  }

  const metadata =
    typeof data['metadata'] === 'object' && data['metadata'] !== null
      ? (data['metadata'] as Record<string, unknown>)
      : {};
  const standardId = metadata['standard'];

  if (typeof standardId === 'string' && KEBAB_CASE.test(standardId)) {
    const standard = standards.byId.get(standardId);

    if (standard === undefined) {
      report(
        fieldLine(markdown, 'standard'),
        `the standard "${standardId}" does not exist in ${path.relative(process.cwd(), standards.folder) || '.'}`,
      );
    } else {
      if (!standard.skills.includes(name)) {
        problems.push({
          file: standard.file,
          line: 1,
          message: `"skills" must list "${name}", which names this standard (DOC-5)`,
        });
      }

      problems.push(
        ...checkRequirementBlock(file, markdown, standard, standards),
      );
    }
  } else {
    report(
      fieldLine(markdown, 'metadata'),
      'metadata.standard must name the source standard (DOC-5)',
    );
  }

  problems.push(...checkCitedIds(file, markdown, standards));

  return problems;
}

/**
 * Checks that each skill a standard lists exists next to the checked skills,
 * and names that standard back.
 *
 * @param standards - The standards, by ID and by requirement prefix.
 * @param skillFiles - The absolute paths of the checked `SKILL.md` files.
 * @returns The problems, in the standards.
 */
export function checkStandardSkills(
  standards: Readonly<Standards>,
  skillFiles: readonly string[],
): FileProblem[] {
  const roots = [
    ...new Set(skillFiles.map((file) => path.dirname(path.dirname(file)))),
  ];
  const problems: FileProblem[] = [];

  for (const standard of standards.byId.values()) {
    for (const name of standard.skills) {
      const skillFile = roots
        .map((root) => path.join(root, name, 'SKILL.md'))
        .find((candidate) => existsSync(candidate));

      if (skillFile === undefined) {
        problems.push({
          file: standard.file,
          line: 1,
          message: `the skill "${name}" does not exist`,
        });
      } else {
        const data = readFrontmatter(
          splitMarkdown(readFileSync(skillFile, 'utf8')),
        );
        const metadata =
          typeof data['metadata'] === 'object' && data['metadata'] !== null
            ? (data['metadata'] as Record<string, unknown>)
            : {};
        const named = metadata['standard'];

        if (typeof named === 'string' && named !== standard.id) {
          problems.push({
            file: standard.file,
            line: 1,
            message: `the skill "${name}" names the standard "${named}"`,
          });
        }
      }
    }
  }

  return problems;
}

/**
 * The start marker of a requirement block, even when it is malformed.
 */
const ANY_BLOCK_START = /^\s*<!--\s*famiglio:requirements:start\b/u;

/**
 * Writes the requirement block of a skill's standard into its `SKILL.md`:
 * replaces a block whose requirements differ, keeping its comment line, or
 * adds one before the first `##` heading of the body. Leaves alone a skill
 * whose block is up to date, or that names no standard of the folder.
 *
 * @param file - The absolute path of the `SKILL.md`.
 * @param standards - The standards, by ID and by requirement prefix.
 * @returns The new text of the file, or `undefined` when it does not change.
 * @throws {Error} When the block has a start marker and no end marker.
 */
export function syncRequirementBlock(
  file: string,
  standards: Readonly<Standards>,
): string | undefined {
  const content = readFileSync(file, 'utf8');
  const markdown = splitMarkdown(content);
  const data = readFrontmatter(markdown);
  const metadata =
    typeof data['metadata'] === 'object' && data['metadata'] !== null
      ? (data['metadata'] as Record<string, unknown>)
      : {};
  const id = metadata['standard'];
  const standard = typeof id === 'string' ? standards.byId.get(id) : undefined;

  if (
    standard === undefined ||
    checkRequirementBlock(file, markdown, standard, standards).length === 0
  ) {
    return undefined;
  }

  const block = requirementBlock(standard);
  const found = findRequirementBlock(markdown);
  const lines = [...markdown.lines];

  if (found === undefined) {
    if (
      proseLines(markdown, true).some(([, text]) => ANY_BLOCK_START.test(text))
    ) {
      throw new Error(
        `${file} has a requirement start marker without its end marker. Fix the block by hand, then sync again.`,
      );
    }

    const heading = proseLines(markdown, true).find(([, text]) =>
      text.startsWith('## '),
    );

    lines.splice(heading?.[0] ?? lines.length, 0, ...block, '');
  } else {
    const comment = lines[found.start + 1];

    // Keep the comment of a block written by another tool, such as rede's.
    if (comment?.startsWith('<!--') === true && found.id === standard.id) {
      block[1] = comment;
    }

    lines.splice(found.start, found.end - found.start + 1, ...block);
  }

  return lines.join(content.includes('\r\n') ? '\r\n' : '\n');
}
