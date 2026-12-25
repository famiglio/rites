/**
 * @file Compares the skill of a package with its assets.
 */

import path from 'node:path';

import { readInsideCwd } from '../../../lib/safe-path/read-inside-cwd.js';
import { doesPublishAssets } from './does-publish-assets.js';
import { findNamedAssets } from './find-named-assets.js';
import { isCopy } from './is-copy.js';
import { listPackageFiles } from './list-package-files.js';
import { readManifest } from './read-manifest.js';

/**
 * Compares the skill of one package with its assets.
 *
 * @param root - The absolute path of the package.
 * @param skill - The text of its skills.
 * @returns The problems, one sentence for each.
 */
export function findProblems(root: string, skill: string): string[] {
  // 1. Check that the package publishes its assets.
  const assets = listPackageFiles(path.join(root, 'assets'));
  const manifest = readManifest(root);
  const problems: string[] = [];
  if (assets.length > 0 && !doesPublishAssets(manifest)) {
    problems.push(
      'package.json does not publish assets/**: add it to "files".',
    );
  }

  // 2. Every asset that the skill names must exist.
  const named = findNamedAssets(skill, manifest.name);
  for (const file of named) {
    if (!assets.includes(file)) {
      problems.push(
        `The skill uses assets/${file}, which does not exist: correct the path, or add the file.`,
      );
    }
  }

  // 3. The skill must use every asset, and copy none.
  const blocks = Array.from(
    skill.matchAll(/^ *```\w+\n(?<code>.*?)^ *```$/gmsu),
    ({ groups }) => groups?.['code'] ?? '',
  );
  for (const file of assets) {
    if (!named.has(file)) {
      problems.push(
        `The skill does not use assets/${file}: tell the agent to copy it from the package.`,
      );
    }
    const text = readInsideCwd(path.join(root, 'assets', file));
    if (blocks.some((block) => isCopy(block, text))) {
      problems.push(
        `The skill repeats the text of assets/${file}: remove the code block, and copy the file from the package.`,
      );
    }
  }

  return problems;
}
