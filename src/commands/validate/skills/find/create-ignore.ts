/**
 * @file Puts together everything that the search must skip.
 */

import path from 'node:path';

import { createIgnoreRule } from './create-ignore-rule.js';
import type { IsIgnored } from './is-ignored.js';
import { listGitIgnored } from './list-git-ignored.js';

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
 * Builds the test that says which paths to skip.
 *
 * @param options - What to skip.
 * @returns The test. It always skips the `.git` folder.
 */
export function createIgnore(options: IgnoreOptions): IsIgnored {
  const { ignore, includeGitignore } = options;

  // Prepare the tests once, because they run for every file.
  const rules = ignore.map((value) => createIgnoreRule(value));
  const gitIgnored = includeGitignore ? listGitIgnored() : new Set();

  return (file) => {
    const isSkipped = rules.some((isIgnored) => isIgnored(file));
    if (isSkipped || path.basename(file) === '.git') return true;
    if (gitIgnored.size === 0) return false;

    // Git lists an ignored folder without its files, so look at the parents too.
    for (let current = file; ; current = path.dirname(current)) {
      if (gitIgnored.has(current)) return true;
      if (current === path.dirname(current)) return false;
    }
  };
}
