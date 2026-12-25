/**
 * @file The check of the optional fields of a skill.
 */

import type { Problem } from '../problem.js';
import type { SkillFile } from '../skill-file.js';

const FIELDS = new Set([
  'allowed-tools',
  'compatibility',
  'description',
  'license',
  'metadata',
  'name',
]);

const MAX_COMPATIBILITY = 500;

/**
 * Checks the optional fields, and looks for unknown ones.
 *
 * @param fields - The fields of the frontmatter.
 * @returns The problems.
 */
export function checkOtherFields(fields: SkillFile['fields']): Problem[] {
  const messages: string[] = [];
  const { compatibility, metadata } = fields;

  // Look for the fields that do not exist.
  for (const field of Object.keys(fields)) {
    if (FIELDS.has(field)) continue;
    messages.push(
      `"${field}" is not a field of the specification. Remove it, or move it to "metadata".`,
    );
  }

  // These fields are optional, but must be texts.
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

  // `metadata` has fields of its own, which must be texts.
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
