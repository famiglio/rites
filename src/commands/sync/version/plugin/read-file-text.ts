/**
 * @file Reads a plugin manifest or `package.json`. Each path is a literal, so
 * that no other file is ever read.
 */

import { readFileSync } from 'node:fs';

import type { ManifestFile } from './manifests.js';

/**
 * Reads the raw text of `package.json` or a supported plugin manifest in the
 * current folder using literal paths.
 *
 * @param file - The file to read.
 * @returns The UTF-8 text of the file.
 */
export function readFileText(file: 'package.json' | ManifestFile): string {
  switch (file) {
    case '.antigravity-plugin/plugin.json': {
      return readFileSync('.antigravity-plugin/plugin.json', 'utf8');
    }
    case '.claude-plugin/plugin.json': {
      return readFileSync('.claude-plugin/plugin.json', 'utf8');
    }
    case 'package.json': {
      return readFileSync('package.json', 'utf8');
    }
    case 'plugin.json': {
      return readFileSync('plugin.json', 'utf8');
    }
  }
}
