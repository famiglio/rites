/**
 * @file Copies the sources into the target folders. Writes to the file system,
 * creating the target folders when they are missing.
 */

import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import { resolveSources } from './resolve-sources.js';
import { resolveTargetFolders } from './resolve-target-folders.js';

/**
 * One copy of a source into a target folder.
 */
export interface CopyOperation {
  /**
  The absolute path of the source file or folder.
  */
  source: string;
  /**
  The absolute path the source is copied to.
  */
  destination: string;
}

/**
 * The options of {@link copyFiles}.
 */
export interface CopyFilesOptions {
  /**
  The folder that relative paths and patterns resolve against.
  */
  cwd?: string;
}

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
  options: CopyFilesOptions = {},
): Promise<CopyOperation[]> {
  const cwd = path.resolve(options.cwd ?? process.cwd());

  // 1. Find what to copy, and where.
  const [sources, targetFolders] = await Promise.all([
    resolveSources(sourcePatterns, cwd),
    resolveTargetFolders(targetPatterns, cwd),
  ]);

  // 2. Make the list of the copies. A source never goes into itself.
  const operations: CopyOperation[] = [];

  for (const source of sources) {
    for (const targetFolder of targetFolders) {
      const destination = path.join(targetFolder, path.basename(source));
      const isSelfOrNested =
        destination === source ||
        destination.startsWith(`${source}${path.sep}`);

      if (!isSelfOrNested) {
        operations.push({ source, destination });
      }
    }
  }

  // 3. The copies run concurrently, so two sources with the same name in one
  // target would race, and the result would depend on which finished last.
  const sourceByDestination = new Map<string, string>();

  for (const { source, destination } of operations) {
    const previous = sourceByDestination.get(destination);

    if (previous !== undefined && previous !== source) {
      throw new Error(
        `Sources ${previous} and ${source} both copy to ${destination}`,
      );
    }

    sourceByDestination.set(destination, source);
  }

  // 4. Copy everything.
  await Promise.all(
    operations.map(async ({ source, destination }) => {
      await mkdir(path.dirname(destination), { recursive: true });
      await cp(source, destination, { recursive: true, force: true });
    }),
  );

  return operations;
}
