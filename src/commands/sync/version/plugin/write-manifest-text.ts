/**
 * @file Writes a plugin manifest. Each path is a literal, so that no other file
 * is ever written.
 */

import { writeFileSync } from 'node:fs';

import type { ManifestFile } from './manifests.js';

/**
 * Writes the raw text of a supported plugin manifest in the current folder
 * using literal paths.
 *
 * @param file - The manifest to write.
 * @param content - The JSON text to write.
 */
export function writeManifestText(file: ManifestFile, content: string): void {
  switch (file) {
    case '.antigravity-plugin/plugin.json': {
      writeFileSync('.antigravity-plugin/plugin.json', content);
      break;
    }
    case '.claude-plugin/plugin.json': {
      writeFileSync('.claude-plugin/plugin.json', content);
      break;
    }
    case 'plugin.json': {
      writeFileSync('plugin.json', content);
      break;
    }
  }
}
