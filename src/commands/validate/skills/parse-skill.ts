/**
 * @file Reads the parts of a `SKILL.md`.
 */

import { parseDocument } from 'yaml';

import type { Problem } from './problem.js';
import type { SkillFile } from './skill-file.js';

/**
 * Splits a `SKILL.md` into its frontmatter and its body.
 *
 * @param content - The content of the file.
 * @returns The parts, or the problem that makes them unreadable.
 */
export function parseSkill(content: string): SkillFile | Problem {
  // Read files from every system in the same way.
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

  // Read the fields, which are YAML.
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
