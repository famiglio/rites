#!/usr/bin/env node
/**
 * @file Writes `.prettierignore` in the current folder with the shared
 * ignore patterns of `@famiglio/prettier-config`.
 *
 * Run it from the project root, after installing the package:
 *
 *   node path/to/write-prettierignore.mjs           # stop if the file exists
 *   node path/to/write-prettierignore.mjs --force   # replace the file
 */

import { existsSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const target = path.resolve('.prettierignore');
const force = process.argv.includes('--force');

// Resolve the package from the project, not from the folder of this script.
const projectRequire = createRequire(path.resolve('package.json'));

let prettierIgnoreFile;
try {
  const entry = projectRequire.resolve(
    '@famiglio/prettier-config/prettierignore',
  );
  ({ prettierIgnoreFile } = await import(pathToFileURL(entry).href));
} catch (error) {
  console.error(
    'Cannot load @famiglio/prettier-config from this folder. Run the script ' +
      'from the project root, after installing the package:\n' +
      '  pnpm add -D @famiglio/prettier-config prettier',
  );
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

if (!force && existsSync(target)) {
  console.error(
    `${target} already exists. Merge the patterns by hand, or run again ` +
      'with --force to replace the file.',
  );
  process.exit(1);
}

writeFileSync(target, prettierIgnoreFile);
console.log(
  `Wrote ${target}. Add the paths of the project before the lines that start with "!".`,
);
