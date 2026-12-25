/**
 * @file The check of the name of a skill.
 */

import path from 'node:path';

import type { Problem } from '../problem.js';
import { findPluginName } from './find-plugin-name.js';

const MAX_NAME = 64;

/**
 * Checks the `name` field.
 *
 * @param name - The value of the field.
 * @param folder - The folder of the skill.
 * @returns The problems.
 */
export function checkName(name: unknown, folder: string): Problem[] {
  if (typeof name !== 'string' || name === '') {
    return [
      { message: '"name" must be a text, and not empty.', rule: 'valid-name' },
    ];
  }

  // Collect every problem, so that the person can fix them together.
  const problems: Problem[] = [];
  const add = (rule: string, message: string): void => {
    problems.push({ message, rule });
  };
  const words = name.split('-');
  const plugin = findPluginName(folder);

  // What the specification asks.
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

  // What the standard of Famiglio asks.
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
