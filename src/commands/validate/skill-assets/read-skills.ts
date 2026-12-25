/**
 * @file Reads the skills of a package.
 */

import path from 'node:path';

import { readInsideCwd } from '../../../lib/safe-path/read-inside-cwd.js';
import { SKILL_FILE } from '../skills/skill-file-name.js';
import { listPackageFiles } from './list-package-files.js';

/**
 * Reads the text of every skill of a package.
 *
 * @param root - The absolute path of the package.
 * @returns The text of its `SKILL.md` files together, or `undefined` when it
 * has none.
 */
export function readSkills(root: string): string | undefined {
  const folder = path.join(root, 'skills');
  const files = listPackageFiles(folder).filter(
    (file) => path.basename(file) === SKILL_FILE,
  );

  return files.length === 0
    ? undefined
    : files
        .map((file) => readInsideCwd(path.join(folder, file)))
        .join('\n')
        // Read files from every system in the same way.
        .replaceAll('\r\n', '\n');
}
