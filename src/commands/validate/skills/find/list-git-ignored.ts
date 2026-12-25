/**
 * @file Asks Git what it ignores.
 */

import { execFileSync } from 'node:child_process';
import path from 'node:path';

/**
 * Lists the files and folders that Git ignores in the repository of the
 * current folder.
 *
 * @returns Their absolute paths. An ignored folder stands for its content.
 */
export function listGitIgnored(): Set<string> {
  const options = {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: 'pipe',
  } as const;
  try {
    // Start from the top of the repository, because Git gives paths from there.
    const up = execFileSync('git', ['rev-parse', '--show-cdup'], options);
    const top = path.resolve(up.trim());
    const list = execFileSync(
      'git',
      [
        'ls-files',
        '--others',
        '--ignored',
        '--exclude-standard',
        '--directory',
        '-z',
      ],
      { ...options, cwd: top },
    );
    const files = list.split('\0').filter((file) => file !== '');
    return new Set(files.map((file) => path.resolve(top, file)));
  } catch (error) {
    throw new Error('--include-gitignore works only in a Git repository.', {
      cause: error,
    });
  }
}
