/**
 * @file Finds what the copies of `rites sync` would create or replace. Reads
 * the file system, and changes nothing.
 */

import { lstat, readdir } from 'node:fs/promises';
import path from 'node:path';

import type { CopyOperation } from './plan-copies.js';
import { statIfExists } from './stat-if-exists.js';

/**
 * One file, or empty folder, that a copy would write.
 */
export interface CopyPreview extends CopyOperation {
  /**
  Whether a file is already at the destination.
  */
  isReplacement: boolean;
}

/**
 * Lists the files that the copies would write, in the order of their names. A
 * folder gives the files inside it, and an empty one that is missing at the
 * destination gives itself.
 *
 * @param operations - The copies to look at.
 * @returns The files, each with whether it replaces another one.
 * @throws {Error} When a file would replace a folder, or a folder a file.
 */
export async function previewCopies(
  operations: readonly CopyOperation[],
): Promise<CopyPreview[]> {
  const previews: CopyPreview[] = [];

  for (const { source, destination } of operations) {
    // A copy keeps a link as a link, so do not follow it: it can also lead back
    // to the folder that holds it.
    const [from, to] = await Promise.all([
      statIfExists(source, lstat),
      statIfExists(destination, lstat),
    ]);
    const isFolder = from?.isDirectory() === true;

    // The copy would fail here too.
    if (to !== undefined && to.isDirectory() !== isFolder) {
      throw new Error(
        `Cannot replace ${isFolder ? 'a file with a folder' : 'a folder with a file'}: ${destination}`,
      );
    }

    if (!isFolder) {
      previews.push({ source, destination, isReplacement: to !== undefined });
      continue;
    }

    // Look inside the folder.
    const names = await readdir(source);

    if (to === undefined && names.length === 0) {
      previews.push({ source, destination, isReplacement: false });
    }

    previews.push(
      ...(await previewCopies(
        names
          .toSorted((first, second) => first.localeCompare(second))
          .map((name) => ({
            source: path.join(source, name),
            destination: path.join(destination, name),
          })),
      )),
    );
  }

  return previews;
}
