/**
 * @file Copies the sources into the target folders. Writes to the file system,
 * creating the target folders when they are missing.
 */

import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';

import type { CopyOperation, CopyOptions } from './plan-copies.js';
import { planCopies } from './plan-copies.js';

/**
 * Copies each source file or folder into each target folder, replacing the
 * files that already exist there. A source is never copied into itself.
 *
 * @param sourcePatterns - The source paths, glob patterns, or `npm:` paths
 * inside installed packages.
 * @param targetPatterns - The target folder paths or glob patterns.
 * @param options - The folder that relative paths resolve against.
 * @returns The copies that were made, empty when nothing matched.
 * @throws {Error} When a literal source does not exist, an `npm:` source is
 * invalid, not installed or leaves its package, or two sources with the same
 * name would be copied to the same place.
 */
export async function copyFiles(
  sourcePatterns: readonly string[],
  targetPatterns: readonly string[],
  options: CopyOptions = {},
): Promise<CopyOperation[]> {
  const operations = await planCopies(sourcePatterns, targetPatterns, options);

  await Promise.all(
    operations.map(async ({ source, destination }) => {
      await mkdir(path.dirname(destination), { recursive: true });
      await cp(source, destination, { recursive: true, force: true });
    }),
  );

  return operations;
}
