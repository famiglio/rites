/**
 * @file Says whether a package publishes its assets.
 */

import type { Manifest } from './manifest.js';

/**
 * Says whether a package publishes its whole `assets/` folder.
 *
 * @param manifest - The parts of its `package.json` that this check reads.
 * @returns Whether `files` has the folder, in one of the ways that npm reads,
 * or is missing: npm then publishes everything.
 */
export function doesPublishAssets(manifest: Manifest): boolean {
  const { files } = manifest;

  return (
    files === undefined ||
    files.some(
      (entry) =>
        typeof entry === 'string' &&
        /^(?:\.?\/)?assets(?:\/(?:\*\*(?:\/\*)?)?)?$/u.test(entry),
    )
  );
}
